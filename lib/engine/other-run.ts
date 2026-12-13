// Feature 063: other social platforms (Reddit, Instagram, TikTok, Facebook). The X winners' ask phrases are copied in as trials;
// when fewer searches are due than a round needs, the AI writes more phrases like the winners, so the engine keeps trying until the day's credits end.
// Feature 068: (1) a failing platform no longer aborts the others (Instagram's failures stopped TikTok and Facebook from ever running);
// (2) a query that failed is marked as checked, so the same three queries are not retried every few seconds forever;
// (3) rejected rows are written in one batch per search (an Instagram search now carries its comments as candidates).
// Feature 079a: a post for another city is kept under that city (hidden from Port Harcourt users) and does not count as a saved lead or promote the search.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { screenLead } from './check-intent';
import { searchPlatform, PLATFORM_COST, type Platform } from './other-search';
import { parseOtherPost } from './other-parse';
import { nextStatus, trialSlots, cleanCandidates, phraseToQueries, queryKey, type Status } from './x-cycle-calc';
import { generateQueries } from './ai-queries';
import { AUTO_TOPUP } from './switches';
import { haltReason } from './control';
import { creditsLeft } from './budget';
import { logActivity } from './activity';
import { AllKeysSpentError } from './firecrawl';
import { PORT_HARCOURT } from './cities';

type Db = ReturnType<typeof createAdminSupabase>;
export interface Tally { checked: number; saved: number; rejected: number; credits: number; searched: number }
export type Outcome = 'done' | 'halted' | 'time' | 'credits' | 'failed';
type Due = { url: string; leads_found: number | null; status: Status | null; tries: number | null };

export const PLATFORMS: Platform[] = ['reddit', 'instagram', 'tiktok', 'facebook'];
const PER_ROUND: Record<Platform, number> = { reddit: 3, instagram: 3, tiktok: 3, facebook: 1 };
const FB_MAX_PER_DAY = 3; // a Facebook search costs about 30 credits, so it is capped (owner can change this number)
const FB_MIN_CREDITS = 150;
const STALE_HOURS = 20;
const FAIL_LIMIT = 3; // this many failed searches in a row skip the rest of that platform for this round
const DAY = 86_400_000;
const STRICT = /^"[^"]{3,40}" "(Port Harcourt|Portharcourt|Rivers State)"$/;
const prefix = (p: Platform) => `${p}:query:`;
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const say = (m: string) => logActivity('research', m);
const errText = (e: unknown): string => {
  if (e instanceof Error) return e.message;
  if (typeof e === 'object' && e !== null && 'message' in e) return String((e as { message: unknown }).message);
  try { return JSON.stringify(e); } catch { return String(e); }
};

async function insertTrials(db: Db, p: Platform, qs: string[]): Promise<number> {
  if (!qs.length) return 0;
  const at = new Date().toISOString();
  const rows = qs.map((q) => ({ url: `${prefix(p)}${q}`, platform: p, kind: 'query', niche: 'Ask phrases', status: 'trial', tries: 0, generated_at: at }));
  const { data, error } = await db.from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true }).select('id');
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

async function names(db: Db, platform: string, status: string, n: number): Promise<string[]> {
  const { data } = await db.from('sources').select('url').eq('platform', platform).eq('kind', 'query').eq('status', status).limit(n);
  return (data ?? []).map((r) => String(r.url).slice(`${platform}:query:`.length));
}

/** The X winners (strict "phrase" "city" format) become trials on this platform. */
async function seedFromX(db: Db, p: Platform): Promise<number> {
  return insertTrials(db, p, (await names(db, 'x', 'winner', 100)).filter((q) => STRICT.test(q)));
}

/** The AI reads the X winners and this platform's winners and writes more phrases like them. At most once per 2 minutes per platform. */
async function aiTopUp(db: Db, p: Platform): Promise<number> {
  if (!process.env.GROQ_API_KEY) return 0;
  const since = new Date(Date.now() - 120_000).toISOString();
  const recent = await db.from('sources').select('id', { count: 'exact', head: true }).eq('platform', p).eq('kind', 'query').gt('generated_at', since);
  if ((recent.count ?? 0) > 0) return 0;
  const { data: all } = await db.from('sources').select('url').eq('platform', p).eq('kind', 'query');
  const stored = new Set((all ?? []).map((r) => queryKey(String(r.url).slice(prefix(p).length))));
  const [xw, pw, pr] = await Promise.all([names(db, 'x', 'winner', 30), names(db, p, 'winner', 20), names(db, p, 'retired', 20)]);
  const gen = await generateQueries({ niche: p, want: 12, winners: xw, generalWinners: pw, retired: pr, saved: [], web: [] });
  if (!gen.ok) { await say(`${p}: AI did not answer (${gen.status}); no new phrases.`); return 0; }
  const n = await insertTrials(db, p, cleanCandidates(phraseToQueries(gen.queries), stored, 24));
  if (n > 0) await say(`${p}: not enough searches were due, so the AI wrote ${n} new ones from the winners.`);
  return n;
}

async function pickDue(db: Db, p: Platform, cutoff: string, size: number): Promise<Due[]> {
  const pull = async (): Promise<Due[]> => {
    const due = `last_checked_at.is.null,last_checked_at.lt.${cutoff}`;
    const base = () => db.from('sources').select('url, leads_found, status, tries').eq('platform', p).eq('kind', 'query').or(due).limit(size);
    const [w, t] = await Promise.all([
      base().eq('status', 'winner').order('last_found_at', { ascending: false, nullsFirst: false }),
      base().eq('status', 'trial').order('last_checked_at', { ascending: true, nullsFirst: true }),
    ]);
    const winners = (w.data ?? []) as Due[];
    const trials = (t.data ?? []) as Due[];
    const n = trialSlots(size, winners.length, trials.length);
    return [...winners.slice(0, size - n), ...trials.slice(0, n)];
  };
  const first = await pull();
  if (first.length >= size) return first;
  let added = 0;
  try { if (AUTO_TOPUP) added = (await seedFromX(db, p)) || (await aiTopUp(db, p)); } catch (e) { await say(`${p}: top-up failed (${errText(e)})`); } // feature 076: off
  return added > 0 ? pull() : first;
}

/** Addresses already saved as leads or already rejected. Looked up in chunks so a long list never overflows the request address. */
async function knownUrls(db: Db, urls: string[]): Promise<Set<string>> {
  const seen = new Set<string>();
  for (let i = 0; i < urls.length; i += 30) {
    const part = urls.slice(i, i + 30);
    const [a, b] = await Promise.all([
      db.from('leads').select('source_url').in('source_url', part),
      db.from('rejected_items').select('url').in('url', part),
    ]);
    for (const x of a.data ?? []) seen.add(x.source_url as string);
    for (const x of b.data ?? []) seen.add(x.url as string);
  }
  return seen;
}

async function facebookRoom(db: Db): Promise<number> {
  const start = new Date(); start.setUTCHours(0, 0, 0, 0);
  const { count } = await db.from('sources').select('id', { count: 'exact', head: true }).eq('platform', 'facebook').eq('kind', 'query').gte('last_checked_at', start.toISOString());
  return Math.max(0, FB_MAX_PER_DAY - (count ?? 0));
}

export async function runOtherPlatforms(db: Db, jobId: string, deadline: number, tally: Tally): Promise<Outcome> {
  const now = new Date();
  const from = ymd(new Date(now.getTime() - DAY));
  const to = ymd(now);
  const cutoff = new Date(now.getTime() - STALE_HOURS * 3_600_000).toISOString();
  let okSearches = 0;
  let failedPlatforms = 0;
  for (const p of PLATFORMS) {
    let size = PER_ROUND[p];
    if (p === 'facebook') size = Math.min(size, await facebookRoom(db));
    if (size <= 0) continue;
    let due: Due[];
    try { due = await pickDue(db, p, cutoff, size); } catch (e) { await say(`${p}: could not read queries (${errText(e)})`); continue; }
    if (!due.length) continue;
    await say(`${p}: ${due.length} searches ready (${due.filter((d) => d.status === 'winner').length} winners).`);
    let failRun = 0;
    for (const s of due) {
      if (await haltReason(jobId)) return 'halted';
      if (Date.now() > deadline) return 'time';
      const left = await creditsLeft('social');
      if (left < PLATFORM_COST[p] || (p === 'facebook' && left < FB_MIN_CREDITS)) { await say(`${p}: stopped, only ${left} social credits left today.`); break; }
      const query = String(s.url).slice(prefix(p).length);
      let found = 0;
      try {
        await say(`${p} search: ${query}`);
        const r = await searchPlatform(p, query, from, to);
        failRun = 0;
        okSearches += 1;
        tally.searched += 1;
        tally.credits += r.credits;
        const urls = r.posts.map((x) => x.url);
        const seen = await knownUrls(db, urls);
        let fresh = 0;
        const rejects: { url: string; reason: string; job_id: string }[] = [];
        for (const item of r.posts) {
          if (seen.has(item.url)) continue;
          seen.add(item.url);
          tally.checked += 1;
          fresh += 1;
          const parsed = parseOtherPost(p, item, now);
          const row = parsed.ok ? buildLead(parsed.lead, now) : null;
          if (row && p === 'facebook' && item.name) row.poster = item.name;
          const lead = await screenLead(row, { chooseCity: !item.cityKnown }); // feature 079a: a comment keeps the city of the reel it answers
          if (lead) {
            const { error } = await db.from('leads').upsert(lead, { onConflict: 'source_url', ignoreDuplicates: true });
            if (error) throw error;
            if (lead.intent_status === 'clear') {
              if (lead.city === PORT_HARCOURT) { tally.saved += 1; found += 1; await say(`SAVED lead from ${p} (${lead.temperature}, score ${lead.score}): ${item.url}`); }
              else await say(`KEPT for ${lead.city} (clear, hidden from Port Harcourt users): ${item.url}`);
            }
            else await say(`UNCLEAR, waiting for you (${lead.intent_reason}): ${item.url}`);
          } else {
            tally.rejected += 1;
            rejects.push({ url: item.url, reason: parsed.ok ? 'too weak or too old' : parsed.reason, job_id: jobId });
          }
        }
        if (rejects.length) await db.from('rejected_items').insert(rejects);
        const nx = nextStatus((s.status ?? 'trial') as Status, Number(s.tries ?? 0), found);
        await db.from('sources').update({
          leads_found: Number(s.leads_found ?? 0) + found, last_checked_at: new Date().toISOString(), status: nx.status, tries: nx.tries,
          ...(found > 0 ? { last_found_at: new Date().toISOString() } : {}),
        }).eq('url', s.url);
        if (s.status !== nx.status) await say(`  ${p} query is now ${nx.status}: ${query}`);
        await say(`  result: ${r.posts.length} posts, ${fresh} new, ${found} saved, ${r.credits} credits.`);
      } catch (e) {
        if (e instanceof AllKeysSpentError) { await say('Other platforms stopped: every Firecrawl key is used up.'); return 'credits'; }
        failRun += 1;
        await say(`${p} search failed (${failRun} in a row): ${errText(e)}`);
        // A failed query rests like a checked one (tries and status stay), so it is not retried over and over in the same minute.
        await db.from('sources').update({ last_checked_at: new Date().toISOString() }).eq('url', s.url);
        if (failRun >= FAIL_LIMIT) { failedPlatforms += 1; await say(`${p}: ${FAIL_LIMIT} failures in a row, skipping it for this round.`); break; }
      }
    }
  }
  return okSearches === 0 && failedPlatforms > 0 ? 'failed' : 'done';
}
