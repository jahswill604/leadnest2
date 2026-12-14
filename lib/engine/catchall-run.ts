// Feature 084b. The search runner: ONE bounded step per call (about 30 seconds). Called by the /admin button and the heartbeat (084c, catchall-switch.ts).
// A step: read the saved state, start a new day if needed, ask planStep (catchall-budget-calc.ts) whether to search, pick the due openers,
// search them, sort and screen every result, save the real requests (clear) and the doubtful ones (unclear) to `leads`, put the noise in
// `rejected_items`, update each opener's status, then book the step.
// The state lives in public.engine_kv under the key `search_run`. Every step is written to engine_log (source 'research', lines start with "Search:").
// Feature 084a4 (owner, 2026-12-14): this engine keeps posts from the last 3 days (SEARCH_WINDOW_HOURS).
// Feature 084c: credits are counted under 'search' (not 'social'). The post date is read from the address when it holds one; a post with no date at all goes to Unclear.
// A post already in `leads` or `rejected_items` is skipped before anything else (knownUrls), so a repeat is never saved twice.
// Feature 090: 10 results per search (3 times cheaper) and hidden Google links are resolved (catchall-redirect.ts).
// Feature 089 (owner, 2026-12-14): the search keeps going in ROUNDS, like the Firecrawl agent. A phrase is due once per round (not "3 hours since its last use").
// When phrases run low, Groq writes more (told how the results word their requests). The round ends after DRY_LIMIT searches in a row with no new request,
// or when no new phrase can be found; only then does the engine rest 4 hours. The next round starts after the rest. Rules: catchall-round-calc.ts.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { screenLead } from './check-intent';
import { parseXPost } from './social';
import { post, findWebHits, reportedCost, AllKeysSpentError } from './firecrawl';
import { nextStatus, type Status } from './x-cycle-calc';
import { isPaused } from './control';
import { postedFromUrl } from './url-date';
import { bookStep } from './search-step';
import { topUpCatchall } from './catchall-topup';
import { keepOrder } from './catchall-gen-calc';
import { resolveHidden } from './catchall-redirect';
import { logActivity } from './activity';
import { PORT_HARCOURT } from './cities';
import {
  OPENER_PREFIX, RECENT_FILTER, SEARCH_COST, SEARCH_WINDOW_HOURS, seedRows, nextOpeners, searchText, realUrl, platformOf, sortHit, ageHint, tooOld,
  emptyTally, oldestOpeners, type Tally, type OpenerRow,
} from './catchall-calc';
import { searchDailyCap, rollBudget, planStep, PAUSE_MS, PAUSE_HOURS } from './catchall-budget-calc';
import { STATE_KEY, parseState, addTally, addRun, siteOf, profileOf, type SearchState } from './catchall-state';
import {
  ROUND_KEY, DRY_LIMIT, READY_MIN, newRound, parseRound, roundStale, afterSearch, endRound, needsTopUp, addLearned, type Round,
} from './catchall-round-calc';

type Db = ReturnType<typeof createAdminSupabase>;
export type StepOutcome = 'ran' | 'resting' | 'capped' | 'halted' | 'credits';
export interface StepResult { outcome: StepOutcome; why: string; tally: Tally }

const STEP_MS = 30_000; // a Vercel step is cut off at 60 seconds; one search can take up to 25
const DUE_HOURS = 3; // only used when no round is given: an opener searched less than this long ago is not due
const SEARCH_LIMIT = 10; // Feature 090: 30 results cost 6 credits, 10 cost 2. The same credits now buy 3 times as many searches.
const FAIL_LIMIT = 3;
const UNKNOWN_BALANCE = 1_000_000; // the real Firecrawl balance is not read here: post() stops the step with AllKeysSpentError when every key is empty
const say = (m: string) => logActivity('research', `Search: ${m}`);
/** A short, readable form of an address for the log: no scheme, no long tokens. */
const shortUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/([?&]url=)[^&]{12,}/, '$1...').slice(0, 70);
const skipLine = (why: string, url: string) => say(`skipped (${why.replace(/^search: /, '')}): ${shortUrl(url)}`);
const errText = (e: unknown): string => {
  if (e instanceof Error) return e.message;
  if (typeof e === 'object' && e !== null && 'message' in e) return String((e as { message: unknown }).message);
  try { return JSON.stringify(e); } catch { return String(e); }
};

async function loadState(db: Db, now: Date, cap: number): Promise<SearchState> {
  const { data } = await db.from('engine_kv').select('value').eq('key', STATE_KEY).maybeSingle();
  return parseState(data?.value, now, cap);
}

async function saveState(db: Db, s: SearchState) {
  const { error } = await db.from('engine_kv').upsert({ key: STATE_KEY, value: s }, { onConflict: 'key' });
  if (error) console.error('search state not saved', error.message);
}

/** Feature 089. The open round, or a new one when there is none, the last one is over, or it has been open too long. */
async function loadRound(db: Db, now: Date): Promise<Round> {
  const { data } = await db.from('engine_kv').select('value').eq('key', ROUND_KEY).maybeSingle();
  const saved = parseRound(data?.value);
  if (saved && !saved.over && !roundStale(saved, now)) return saved;
  await say(`new round: every phrase is searched once, Groq writes more when they run low, and the round ends when ${DRY_LIMIT} searches in a row find nothing new.`);
  return newRound(now);
}

async function saveRound(db: Db, r: Round) {
  const { error } = await db.from('engine_kv').upsert({ key: ROUND_KEY, value: r }, { onConflict: 'key' });
  if (error) console.error('search round not saved', error.message);
}

/** Puts the starting openers in `sources` the first time. If the table has no `origin` column the rows are saved without it. */
async function ensureOpeners(db: Db, now: Date) {
  const { count } = await db.from('sources').select('id', { count: 'exact', head: true }).eq('platform', 'catchall').eq('kind', 'query');
  if ((count ?? 0) > 0) return;
  const rows = seedRows(now.toISOString());
  let { error } = await db.from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true });
  if (error && /origin/i.test(error.message)) {
    ({ error } = await db.from('sources').upsert(rows.map(({ origin: _o, ...r }) => r), { onConflict: 'url', ignoreDuplicates: true }));
  }
  if (error) throw new Error(`could not seed openers: ${error.message}`);
  await say(`first run: ${rows.length} starting openers saved.`);
}

type Stored = OpenerRow & { leadsFound: number; tries: number };
/** The phrases to search now. `since` is when the round started: a phrase searched since then is done for this round (feature 089). */
async function dueOpeners(db: Db, size: number, now: Date, manual = false, since?: string): Promise<Stored[]> {
  const { data } = await db.from('sources').select('url, status, last_checked_at, last_found_at, leads_found, tries').eq('platform', 'catchall').eq('kind', 'query');
  const all: Stored[] = (data ?? []).map((r) => ({
    url: String(r.url), status: (r.status ?? 'trial') as OpenerRow['status'], lastCheckedAt: (r.last_checked_at as string | null) ?? null,
    lastFoundAt: (r.last_found_at as string | null) ?? null, leadsFound: Number(r.leads_found ?? 0), tries: Number(r.tries ?? 0),
  }));
  const cutoff = since ?? new Date(now.getTime() - DUE_HOURS * 3_600_000).toISOString();
  let chosen = nextOpeners(all, size, cutoff);
  // Feature 086: the owner pressed the button and every phrase was used lately: search the ones used longest ago, so the press always does something.
  if (manual && chosen.length === 0) chosen = oldestOpeners(all, size);
  // Feature 088: keep the order they were chosen in (best first). A step only has time for about 2 searches, so the order decides which ones run.
  return keepOrder(chosen, all);
}

/** Addresses already saved as leads or already rejected. Looked up in chunks so a long list never overflows the request address. */
async function knownUrls(db: Db, urls: string[]): Promise<Set<string>> {
  const seen = new Set<string>();
  for (let i = 0; i < urls.length; i += 30) {
    const part = urls.slice(i, i + 30);
    const [a, b] = await Promise.all([db.from('leads').select('source_url').in('source_url', part), db.from('rejected_items').select('url').in('url', part)]);
    for (const x of a.data ?? []) seen.add(x.source_url as string);
    for (const x of b.data ?? []) seen.add(x.url as string);
  }
  return seen;
}

/** The search engine's own meter. Never throws: losing a count must not stop a search. */
async function recordSearchCredits(db: Db, n: number) {
  const { error } = await db.rpc('add_credits', { p_day: new Date().toISOString().slice(0, 10), p_source: 'search', p_n: Math.round(n) });
  if (error) console.error('search credit count failed', error.message);
}

/** What a search cost: the figure Firecrawl reports, else about 2 credits per 10 results, and nothing when there were no results. */
function costOf(json: unknown, results: number): number {
  const rep = reportedCost(json);
  if (rep !== null) return rep;
  const d = typeof json === 'object' && json !== null ? (json as { creditsUsed?: unknown }).creditsUsed : undefined;
  if (typeof d === 'number') return d;
  return results > 0 ? Math.ceil(results / 10) * SEARCH_COST : 0;
}

export async function runCatchallStep(opts: { now?: Date; budgetMs?: number; manual?: boolean } = {}): Promise<StepResult> {
  const db = createAdminSupabase();
  const now = opts.now ?? new Date();
  const deadline = Date.now() + (opts.budgetMs ?? STEP_MS);
  const cap = searchDailyCap(process.env.SEARCH_DAILY_CAP);
  const state = await loadState(db, now, cap);
  let budget = rollBudget(state.budget, now, cap);
  const tally = emptyTally();
  if (opts.manual) budget = { ...budget, pausedUntil: null, why: null }; // the owner's press ends a rest, the cap still applies

  if (await isPaused()) return { outcome: 'halted', why: 'The engine is paused.', tally };

  const plan = planStep(budget, now, UNKNOWN_BALANCE);
  if (!plan.go) {
    if (state.note !== plan.why) await say(plan.why);
    await saveState(db, { ...state, budget, note: plan.why });
    return { outcome: plan.resumeAt ? 'resting' : 'capped', why: plan.why, tally };
  }

  await ensureOpeners(db, now);
  // Feature 089: the round decides what is due. When phrases run low, Groq writes more right now (no 3 hour wait), told how this round's results word their requests.
  let round = await loadRound(db, now);
  const ready = await dueOpeners(db, plan.searches, now, false, round.startedAt);
  if (needsTopUp(round, ready.length, Math.min(READY_MIN, plan.searches))) {
    await topUpCatchall(now, { force: true, words: round.learned });
    round = { ...round, topUps: round.topUps + 1 };
  }
  const openers = await dueOpeners(db, plan.searches, now, !!opts.manual, round.startedAt);
  if (openers.length === 0) round = endRound(round, 'every phrase was searched and no new ones could be written');
  await say(`${openers.length} searches ready (${openers.filter((o) => o.status === 'winner').length} winners), ${Math.floor(budget.pot)} credits in the pot.`);

  let outcome: StepOutcome = 'ran';
  let failRun = 0;
  for (const s of openers) {
    if (Date.now() > deadline) { await say('step time is up, the rest waits for the next step.'); break; }
    if (await isPaused()) { outcome = 'halted'; break; }
    const query = s.url.slice(OPENER_PREFIX.length);
    let found = 0;
    try {
      await say(`searching ${query}`);
      const res = await post('/v2/search', { query: searchText(query), limit: SEARCH_LIMIT, sources: ['web'], tbs: RECENT_FILTER });
      if (!res.ok) throw new Error(`Firecrawl search ${res.status}`);
      const json: unknown = await res.json();
      // Feature 090: hidden Google links (google.com/goto?url=TOKEN) are followed to the real post address instead of being thrown away.
      const found0 = await resolveHidden(findWebHits(json));
      const hits = found0.hits;
      if (found0.hidden > 0) await say(`  ${found0.resolved} of ${found0.hidden} hidden links resolved to real addresses${found0.resolved < found0.hidden && found0.sample ? ` (the rest: ${found0.sample})` : ''}.`);
      const credits = costOf(json, hits.length);
      if (credits > 0) await recordSearchCredits(db, credits);
      failRun = 0;
      tally.searched += 1;
      tally.credits += credits;
      tally.results += hits.length;

      await say(`  got ${hits.length} results, checking each one.`);
      const urls = hits.map((h) => realUrl(h.url));
      const seen = await knownUrls(db, urls); // anything already in the database is a repeat and is never saved again
      const rejects: { url: string; reason: string }[] = [];
      const askTexts: string[] = []; // how the requests in this search's results are worded, shown to Groq for the next phrases
      let fresh = 0;
      let saved = 0;
      let unclear = 0;
      for (const h of hits) {
        const url = realUrl(h.url);
        if (seen.has(url)) { tally.repeats += 1; await skipLine('already seen', url); continue; }
        seen.add(url);
        fresh += 1;
        tally.fresh += 1;
        const text = [h.title, h.description].filter(Boolean).join('. ').replace(/\s+/g, ' ').trim();
        const sorted = sortHit(url, text);
        if (sorted.bucket === 'noise') { tally.noise += 1; rejects.push({ url, reason: `search: ${sorted.why}` }); await skipLine(sorted.why, url); continue; }
        askTexts.push(text);
        const exact = postedFromUrl(url, now);
        const hint = exact ? { at: exact.getTime(), how: 'date in the address' } : ageHint(text, now);
        if (hint && tooOld(hint.at, now)) { tally.old += 1; rejects.push({ url, reason: `search: too old (${hint.how})` }); await skipLine(`too old, ${hint.how}`, url); continue; }
        const postedAt = new Date(Math.min(hint?.at ?? now.getTime(), now.getTime())).toISOString(); // no date anywhere: it counts as found now, but is held as Unclear below
        const prof = profileOf(url);
        const parsed = parseXPost({ id: url, username: 'poster', url, text, created_at: postedAt }, now, { anyCity: true, windowHours: SEARCH_WINDOW_HOURS });
        if (!parsed.ok) { tally.noise += 1; rejects.push({ url, reason: `search: ${parsed.reason}` }); await skipLine(parsed.reason, url); continue; }
        const row = buildLead({ ...parsed.lead, platform: siteOf(platformOf(url)), contact: prof?.profile ?? url, contactKind: 'profile' }, now, SEARCH_WINDOW_HOURS);
        if (row) row.poster = prof ? `@${prof.handle}` : null;
        let lead = await screenLead(row, { chooseCity: true });
        if (!lead) { tally.old += 1; rejects.push({ url, reason: 'search: too weak or too old' }); await skipLine('too weak or too old', url); continue; }
        if (lead.intent_status === 'clear' && sorted.seller) lead = { ...lead, intent_status: 'unclear', intent_reason: 'request mixed with seller wording' };
        // The search time filter lets old posts through, so an undated post is never shown to users without the owner's look.
        if (!hint && lead.intent_status === 'clear') lead = { ...lead, intent_status: 'unclear', intent_reason: 'no date shown, check it is recent' };
        const { error } = await db.from('leads').upsert(lead, { onConflict: 'source_url', ignoreDuplicates: true });
        if (error) throw error;
        if (lead.intent_status === 'clear') {
          if (lead.city === PORT_HARCOURT) { saved += 1; await say(`SAVED lead from ${platformOf(url)} (${lead.temperature}, score ${lead.score}): ${url}`); }
          else await say(`KEPT for ${lead.city} (clear, hidden from Port Harcourt users): ${url}`);
        } else { unclear += 1; await say(`UNCLEAR, waiting for you (${lead.intent_reason}): ${url}`); }
      }
      tally.match += saved;
      tally.unclear += unclear;
      found = saved;
      if (rejects.length) {
        const { error } = await db.from('rejected_items').insert(rejects);
        if (error) await say(`could not store ${rejects.length} rejected results (${error.message}).`);
      }
      const nx = nextStatus(s.status as Status, s.tries, found);
      await db.from('sources').update({
        leads_found: s.leadsFound + found, last_checked_at: new Date().toISOString(), status: nx.status, tries: nx.tries,
        ...(found > 0 ? { last_found_at: new Date().toISOString() } : {}),
      }).eq('url', s.url);
      if (s.status !== nx.status) await say(`  opener is now ${nx.status}: ${query}`);
      await say(`  result: ${hits.length} results, ${fresh} new, ${saved} saved, ${unclear} unclear, ${credits} credits.`);
      // Book what was spent after every search, so a step cut off by the server cannot spend the same credits twice.
      await saveState(db, { ...state, budget: { ...budget, pot: Math.max(0, budget.pot - tally.credits), spentToday: budget.spentToday + tally.credits } });
      // Feature 089: book the search in the round. Any new request (real or unclear) clears the dry count; DRY_LIMIT dry searches in a row end the round.
      round = afterSearch(addLearned(round, askTexts), saved + unclear);
      await saveRound(db, round);
      await say(`  round: ${round.searched} searched, ${round.dry} in a row with nothing new (the round ends at ${DRY_LIMIT}).`);
      if (round.over) { await say(`round finished: ${round.why}.`); break; }
    } catch (e) {
      if (e instanceof AllKeysSpentError) { await say('stopped: every Firecrawl key is used up.'); outcome = 'credits'; break; }
      failRun += 1;
      await say(`search failed (${failRun} in a row): ${errText(e)}`);
      await db.from('sources').update({ last_checked_at: new Date().toISOString() }).eq('url', s.url); // a failed opener rests like a checked one
      if (failRun >= FAIL_LIMIT) { await say(`${FAIL_LIMIT} failures in a row, stopping this step.`); break; }
    }
  }

  await saveRound(db, round);
  // The engine rests only when the ROUND is over, not after one step with nothing new. A step cut short by a halt or empty keys never keeps the round open for another try.
  budget = bookStep(budget, now, { searched: tally.searched, credits: tally.credits, newLeads: tally.match + tally.unclear, stillDue: round.over || outcome !== 'ran' ? 0 : 1 });
  if (round.over) budget = { ...budget, pausedUntil: new Date(now.getTime() + PAUSE_MS).toISOString(), why: `Round finished (${round.why}). Resting ${PAUSE_HOURS} hours, then a new round.` };
  const note = budget.why;
  const next: SearchState = {
    budget,
    totals: addTally(state.totals, tally),
    runs: tally.searched > 0 ? addRun(state.runs, { at: now.toISOString(), searched: tally.searched, credits: tally.credits, real: tally.match, unclear: tally.unclear }) : state.runs,
    note,
  };
  await saveState(db, next);
  await say(`step done: ${tally.searched} searches, ${tally.credits} credits, ${tally.match} real, ${tally.unclear} unclear, ${tally.noise} noise, ${tally.old} old, ${tally.repeats} repeats. ${note ?? 'The round carries on with the next phrases.'}`);
  return { outcome, why: note ?? 'Carrying on.', tally };
}
