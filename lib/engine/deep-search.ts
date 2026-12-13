// Feature 070b: deep web search. Firecrawl web search (past day under the 24 hour rule) over Facebook, Instagram, TikTok, Threads, LinkedIn,
// Nairaland and every other public page, using the X winners' ask phrases and the city spellings: site:<host> "phrase" "city".
// A hit becomes a lead only with a phone number written in its text (the website contact rule). Pages that are not behind a login
// (Nairaland, forums, classifieds) are opened once (1 credit, at most 3 per search) to look for the phone number. Social walls use the snippet only.
// Search state lives in the sources table (platform 'deep-web'), so winners, retired queries and the 20 hour rest work like every other channel.
// Feature 070c: 4 searches per round; open searches carry item words (rent apartment, generator ...); every public site seen in a hit is saved as a candidate website source.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { screenLead } from './check-intent';
import { parseSiteBlock } from './other-parse';
import { leadBlocks, blockUrl } from './site-calc';
import { nextStatus, CITY_FORMS, type Status } from './x-cycle-calc';
import { AUTO_TOPUP } from './switches';
import { haltReason } from './control';
import { creditsLeft, recordCredits } from './budget';
import { logActivity } from './activity';
import { post, reportedCost, findWebHits, scrapeMarkdown, AllKeysSpentError, SEARCH_COST_FALLBACK } from './firecrawl';
import { DEEP_HOSTS, DEEP_ITEMS, WALL, queryFor, queryHost, hostOf, hitOk, tbsFor, discoverable } from './deep-calc';
import { cleanDomain } from './site-calc';
import type { Tally, Outcome } from './other-run';

type Db = ReturnType<typeof createAdminSupabase>;
type Due = { url: string; leads_found: number | null; status: Status | null; tries: number | null };
const PLATFORM = 'deep-web';
const PREFIX = 'deep:query:';
const PER_ROUND = 4;
const MAX_DISCOVER = 10; // new website sources saved per search
const DEEP_READS = 3;
const STALE_HOURS = 20;
const MIN_CREDITS = 8;
const say = (m: string) => logActivity('research', m);
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function winnerPhrases(db: Db): Promise<string[]> {
  const { data } = await db.from('sources').select('url').eq('platform', 'x').eq('kind', 'query').eq('status', 'winner').limit(100);
  const out = (data ?? []).map((r) => String(r.url).slice('x:query:'.length).match(/^"([^"]{3,40})" "(?:Port Harcourt|Portharcourt|Rivers State)"$/)?.[1]).filter((x): x is string => !!x);
  return out.length ? [...new Set(out)] : ['looking for', 'I need', 'who can supply', 'where can I get'];
}

async function seed(db: Db): Promise<number> {
  const phrases = (await winnerPhrases(db)).slice(0, 8);
  const cities = CITY_FORMS.slice(0, 2);
  const at = new Date().toISOString();
  const rows: { url: string; platform: string; kind: string; niche: string; status: string; tries: number; generated_at: string }[] = [];
  for (const phrase of phrases) for (const city of cities) for (const h of DEEP_HOSTS) {
    rows.push({ url: `${PREFIX}${queryFor(h, phrase, city)}`, platform: PLATFORM, kind: 'query', niche: 'Deep web', status: 'trial', tries: 0, generated_at: at });
  }
  // Open searches with an item word reach many different sites.
  for (const phrase of phrases.slice(0, 4)) for (const item of DEEP_ITEMS) {
    rows.push({ url: `${PREFIX}${queryFor('', phrase, cities[0], item)}`, platform: PLATFORM, kind: 'query', niche: 'Deep web', status: 'trial', tries: 0, generated_at: at });
  }
  const { data, error } = await db.from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true }).select('id');
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

async function pickDue(db: Db, cutoff: string): Promise<Due[]> {
  const pull = async (): Promise<Due[]> => {
    const { data, error } = await db.from('sources').select('url, leads_found, status, tries').eq('platform', PLATFORM).eq('kind', 'query')
      .in('status', ['winner', 'trial']).or(`last_checked_at.is.null,last_checked_at.lt.${cutoff}`)
      .order('status', { ascending: false }).order('last_checked_at', { ascending: true, nullsFirst: true }).limit(PER_ROUND);
    if (error) throw new Error(error.message);
    return (data ?? []) as Due[];
  };
  const first = await pull();
  if (first.length >= PER_ROUND) return first;
  const added = AUTO_TOPUP ? await seed(db) : 0; // feature 076: off; new searches come once a day
  return added > 0 ? pull() : first;
}

/** One text becomes a lead (clear), an unclear item for the owner, or a rejection. Returns 1 when a clear lead was saved. */
async function keep(db: Db, jobId: string, domain: string, url: string, text: string, now: Date, tally: Tally): Promise<number> {
  const parsed = parseSiteBlock(domain, url, text, now);
  const lead = await screenLead(parsed.ok ? buildLead(parsed.lead, now) : null);
  if (!lead) {
    tally.rejected += 1;
    await db.from('rejected_items').insert({ url, reason: parsed.ok ? 'too weak or too old' : parsed.reason, job_id: jobId });
    return 0;
  }
  const { error } = await db.from('leads').upsert(lead, { onConflict: 'source_url', ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  if (lead.intent_status === 'clear') { tally.saved += 1; await say(`SAVED lead from ${domain} (deep search): ${url}`); return 1; }
  await say(`UNCLEAR, waiting for you (${lead.intent_reason}): ${url}`);
  return 0;
}

/** Every public site that shows up in a deep search becomes a candidate source; sites.ts then checks it is real and searches it. */
async function discover(db: Db, domains: string[]): Promise<number> {
  const clean = [...new Set(domains.filter(discoverable).map(cleanDomain).filter((d): d is string => d !== null))].slice(0, MAX_DISCOVER);
  if (!clean.length) return 0;
  const at = new Date().toISOString();
  const rows = clean.map((d) => ({ url: `https://${d}`, platform: 'web-site', kind: 'website', niche: 'Discovered', status: 'candidate', tries: 0, generated_at: at }));
  const { data, error } = await db.from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true }).select('id');
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

async function seenSet(db: Db, urls: string[]): Promise<Set<string>> {
  const seen = new Set<string>();
  for (let i = 0; i < urls.length; i += 30) {
    const part = urls.slice(i, i + 30);
    const [a, b] = await Promise.all([db.from('leads').select('source_url').in('source_url', part), db.from('rejected_items').select('url').in('url', part)]);
    for (const x of a.data ?? []) seen.add(x.source_url as string);
    for (const x of b.data ?? []) seen.add(x.url as string);
  }
  return seen;
}

async function run(db: Db, jobId: string, deadline: number, tally: Tally): Promise<Outcome> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - STALE_HOURS * 3_600_000).toISOString();
  const tbs = tbsFor(now);
  const due = await pickDue(db, cutoff);
  if (!due.length) return 'done';
  for (const s of due) {
    if (await haltReason(jobId)) return 'halted';
    if (Date.now() > deadline) return 'time';
    if ((await creditsLeft('social')) < MIN_CREDITS) { await say('Deep search: stopped, social credits are nearly used up today.'); return 'credits'; }
    const query = String(s.url).slice(PREFIX.length);
    const host = queryHost(query);
    let found = 0;
    try {
      await say(`Deep search: ${query}`);
      const res = await post('/v2/search', { query, limit: 10, sources: ['web'], tbs });
      if (!res.ok) throw new Error(`Firecrawl search ${res.status}`);
      const json: unknown = await res.json();
      const cost = reportedCost(json) ?? SEARCH_COST_FALLBACK;
      await recordCredits('social', cost);
      tally.credits += cost;
      tally.searched += 1;
      const hits = findWebHits(json).filter((h) => hitOk(h.url, host));
      const added = await discover(db, hits.map((h) => hostOf(h.url))).catch(() => 0);
      if (added > 0) await say(`  ${added} new websites saved as sources to check.`);
      const seen = await seenSet(db, hits.map((h) => h.url));
      let fresh = 0;
      let reads = 0;
      for (const h of hits) {
        if (seen.has(h.url)) continue;
        seen.add(h.url);
        fresh += 1;
        tally.checked += 1;
        const domain = hostOf(h.url);
        const snippet = [h.title, h.description].filter(Boolean).join('. ');
        const first = parseSiteBlock(domain, h.url, snippet, now);
        const canRead = !first.ok && first.reason === 'no phone number' && !WALL.test(domain) && reads < DEEP_READS && Date.now() < deadline;
        if (!canRead) { found += await keep(db, jobId, domain, h.url, snippet, now, tally); continue; }
        reads += 1;
        try {
          const md = await scrapeMarkdown(h.url);
          tally.credits += 1;
          const blocks = leadBlocks(md).map((t) => ({ t, url: blockUrl(h.url, t) }));
          const blockSeen = await seenSet(db, blocks.map((b) => b.url));
          for (const bl of blocks) {
            if (blockSeen.has(bl.url)) continue;
            blockSeen.add(bl.url);
            tally.checked += 1;
            found += await keep(db, jobId, domain, bl.url, bl.t, now, tally);
          }
        } catch (e) {
          if (e instanceof AllKeysSpentError) throw e;
        }
        tally.rejected += 1;
        await db.from('rejected_items').insert({ url: h.url, reason: 'deep read: page read once', job_id: jobId });
      }
      const nx = nextStatus((s.status ?? 'trial') as Status, Number(s.tries ?? 0), found);
      await db.from('sources').update({
        leads_found: Number(s.leads_found ?? 0) + found, last_checked_at: new Date().toISOString(), status: nx.status, tries: nx.tries,
        ...(found > 0 ? { last_found_at: new Date().toISOString() } : {}),
      }).eq('url', s.url);
      if (s.status !== nx.status) await say(`  deep query is now ${nx.status}: ${query}`);
      await say(`  result: ${hits.length} pages, ${fresh} new, ${found} saved, ${cost} credits, ${reads} read in full.`);
    } catch (e) {
      if (e instanceof AllKeysSpentError) return 'credits';
      await say(`Deep search failed on ${query}: ${errText(e)}`);
      await db.from('sources').update({ last_checked_at: new Date().toISOString() }).eq('url', s.url); // rests like a checked one
    }
  }
  return 'done';
}

/** Never throws: a failure here must not stop the website search that follows it. */
export async function runDeepSearch(db: Db, jobId: string, deadline: number, tally: Tally): Promise<Outcome> {
  try {
    return await run(db, jobId, deadline, tally);
  } catch (e) {
    if (e instanceof AllKeysSpentError) return 'credits';
    await say(`Deep search: could not run (${errText(e)})`);
    return 'failed';
  }
}
