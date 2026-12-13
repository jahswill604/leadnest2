// Feature 076 part 2 (owner decisions 2026-12-13).
// Every day the AI writes 5 NEW searches in the winners' shape: one short ask phrase + one place, e.g. "I need" "Lagos".
// Each search is stored as 5 rows, one per platform (X, Instagram, Reddit, TikTok, Facebook), all sharing the same phrase and place.
//   proposed  = waiting for the owner to review (Manual) or approved at once (Automatic)
//   trial     = approved, runs once on each of the 5 platforms with the 7 day window
//   winner    = a real lead on ANY platform: all 5 rows become winners and run once a day
//   blacklisted = all 5 platforms were searched and none found a real lead (flagged, never deleted)
// A post that is already saved still counts as a hit (savedClearCount), so a good search is not blacklisted just because
// another search saved the post first. Posts already stored are skipped by the unique keys on leads (source_url, fingerprint).
import { createAdminSupabase } from '@/lib/supabase/admin';
import { generateQueries } from './ai-queries';
import { isShortAsk, queryKey } from './x-cycle-calc';
import { logActivity } from './activity';

type Db = ReturnType<typeof createAdminSupabase>;

export const DAILY_NEW = 5;
export const SEARCH_PLATFORMS = ['x', 'instagram', 'reddit', 'tiktok', 'facebook'] as const;
const NICHE = 'Ask phrases';
const BACKUP_TABLE = 'sources_backup_20261213';

const STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo',
  'Ekiti', 'Enugu', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Nasarawa', 'Niger', 'Ogun',
  'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];
/** All 36 states and the capital, written the way people write them in posts ("Lagos", "Abuja", "Delta State"). */
export const PLACES: string[] = ['Lagos', 'Abuja', ...STATES.map((s) => `${s} State`), 'Port Harcourt'];

const say = (m: string) => logActivity('research', `New searches: ${m}`);
const errText = (e: unknown): string => (e instanceof Error ? e.message : typeof e === 'object' && e !== null && 'message' in e ? String((e as { message: unknown }).message) : String(e));

/** Reads `"phrase" "place"` out of a stored search address such as x:query:"I need" "Lagos". */
export function parseSearch(url: string): { phrase: string; place: string } | null {
  const m = url.replace(/^[a-z]+:query:/, '').match(/^"([^"]+)" "([^"]+)"$/);
  return m ? { phrase: m[1], place: m[2] } : null;
}

/** An AI phrase is kept only if it is a short plain ask (same rule as the database trigger and the old generator). */
export function cleanPhrase(raw: string): string | null {
  const p = String(raw).replace(/["\u201c\u201d]/g, '').replace(/\s+/g, ' ').trim();
  if (p.length < 3 || p.length > 40 || !isShortAsk(p) || !/^[A-Za-z' ,?-]+$/.test(p)) return null;
  return p;
}

const startOfDayIso = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();

/** Searches the owner's old backup already knew (they were deleted for finding nothing): never propose them again. */
async function knownInBackup(db: Db, urls: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  try {
    for (let i = 0; i < urls.length; i += 30) {
      const { data, error } = await db.from(BACKUP_TABLE).select('url').in('url', urls.slice(i, i + 30));
      if (error) break;
      for (const r of data ?? []) out.add(queryKey(String(r.url)));
    }
  } catch {
    /* the backup table is optional */
  }
  return out;
}

/** Writes today's 5 new searches (5 platforms each) as 'proposed'. Does nothing if today's were already written. Returns how many searches were made. */
export async function generateDailyFive(db: Db, now = new Date()): Promise<number> {
  const today = await db.from('sources').select('id', { count: 'exact', head: true }).eq('origin', 'daily').gte('generated_at', startOfDayIso(now));
  if ((today.count ?? 0) > 0) return 0;

  const { data: xRows, error } = await db.from('sources').select('url, status').eq('platform', 'x').eq('kind', 'query');
  if (error) throw new Error(error.message);
  const stored = new Set<string>();
  const winnerQueries: string[] = [];
  const winnerPhrases: string[] = [];
  const usage = new Map<string, number>();
  for (const r of xRows ?? []) {
    const url = String(r.url);
    const q = parseSearch(url);
    stored.add(queryKey(url.replace(/^x:query:/, '')));
    if (!q) continue;
    usage.set(q.place, (usage.get(q.place) ?? 0) + 1);
    if (r.status === 'winner') {
      winnerQueries.push(url.replace(/^x:query:/, ''));
      if (!winnerPhrases.includes(q.phrase)) winnerPhrases.push(q.phrase);
    }
  }

  // The AI writes new ask phrases like the winners. If it cannot answer, the winners' own phrases are used in new places.
  const gen = await generateQueries({ niche: NICHE, want: 12, winners: winnerQueries, generalWinners: [], retired: [], saved: [], web: [] });
  const aiPhrases = gen.ok ? gen.queries.map(cleanPhrase).filter((p): p is string => !!p && !winnerPhrases.some((w) => queryKey(w) === queryKey(p))) : [];
  if (!gen.ok) await say(`the AI did not answer (${gen.status}); using the winners' phrases in new places.`);
  const pool = [...new Set([...aiPhrases, ...winnerPhrases])];
  if (pool.length === 0) return 0;

  // Places used least come first, so the searches spread across all the states.
  const ranked = [...PLACES].sort((a, b) => (usage.get(a) ?? 0) - (usage.get(b) ?? 0) || a.localeCompare(b));
  const candidates = ranked.slice(0, 12).flatMap((place) => pool.map((phrase) => `x:query:"${phrase}" "${place}"`));
  const backup = await knownInBackup(db, candidates);

  const picked: { phrase: string; place: string }[] = [];
  for (const place of ranked) {
    if (picked.length >= DAILY_NEW) break;
    const start = picked.length; // a different phrase first for each search
    for (let k = 0; k < pool.length; k++) {
      const phrase = pool[(start + k) % pool.length];
      const key = queryKey(`"${phrase}" "${place}"`);
      if (stored.has(key) || backup.has(queryKey(`x:query:"${phrase}" "${place}"`))) continue;
      picked.push({ phrase, place });
      break;
    }
  }
  if (picked.length === 0) return 0;

  const at = now.toISOString();
  const rows = picked.flatMap(({ phrase, place }) =>
    SEARCH_PLATFORMS.map((p) => ({
      url: `${p}:query:"${phrase}" "${place}"`, platform: p, kind: 'query', niche: NICHE, status: 'proposed', tries: 0,
      origin: 'daily', phrase, place, generated_at: at, proposed_at: at,
    })),
  );
  const ins = await db.from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true }).select('id');
  if (ins.error) throw new Error(ins.error.message);
  await say(`${picked.length} new searches written for your review: ${picked.map((s) => `"${s.phrase}" "${s.place}"`).join(', ')}.`);
  return picked.length;
}

export async function newSearchesAuto(db: Db): Promise<boolean> {
  const { data } = await db.from('engine_control').select('new_searches_auto').eq('id', 1).single();
  return Boolean((data as { new_searches_auto?: boolean } | null)?.new_searches_auto);
}

export async function setNewSearchesAuto(db: Db, on: boolean) {
  await db.from('engine_control').update({ new_searches_auto: on, updated_at: new Date().toISOString() }).eq('id', 1);
  if (on) await approveSearches(db);
}

/** Approve: proposed rows become trials and the engine runs them. Pass a phrase and place for one search, nothing for all. */
export async function approveSearches(db: Db, phrase?: string, place?: string): Promise<number> {
  let q = db.from('sources').update({ status: 'trial' }).eq('origin', 'daily').eq('status', 'proposed');
  if (phrase && place) q = q.eq('phrase', phrase).eq('place', place);
  const { data, error } = await q.select('id');
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

/** Skip: the owner does not want this search. It is kept (flagged retired), so it is never written again. */
export async function skipSearch(db: Db, phrase: string, place: string): Promise<number> {
  const { data, error } = await db.from('sources')
    .update({ status: 'retired', retired_at: new Date().toISOString(), blacklist_reason: 'Skipped by owner before it ran' })
    .eq('origin', 'daily').eq('status', 'proposed').eq('phrase', phrase).eq('place', place).select('id');
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

/** How many of these posts are already stored as real (clear) leads. A search that only finds posts we already have is still a hit. */
export async function savedClearCount(db: Db, urls: string[]): Promise<number> {
  let n = 0;
  try {
    for (let i = 0; i < urls.length; i += 30) {
      const { count } = await db.from('leads').select('id', { count: 'exact', head: true }).in('source_url', urls.slice(i, i + 30)).eq('intent_status', 'clear');
      n += count ?? 0;
    }
  } catch {
    /* a failed count only means "no extra hit"; the search itself is not affected */
  }
  return n;
}

export type RunInfo = { hit: boolean; posts: number; fresh: number; saved: number; already: number };

/** Remembers what one search found on one platform, so the 5 platforms can be judged together. Never throws. */
export async function markRun(db: Db, url: string, info: RunInfo) {
  try {
    const { data } = await db.from('sources').select('runs').eq('url', url).maybeSingle();
    await db.from('sources').update({ runs: Number((data as { runs?: number } | null)?.runs ?? 0) + 1, platform_results: { ...info, at: new Date().toISOString() } }).eq('url', url);
  } catch (e) {
    console.error('markRun failed', errText(e));
  }
}

type GroupRow = { id: string; phrase: string | null; place: string | null; platform_results: { hit?: boolean; at?: string } | null };

/**
 * The decision. A search in trial is judged as one: a real lead on ANY platform makes all its rows winners;
 * when EVERY platform has been searched and none found a real lead, all its rows are blacklisted (flagged, never deleted).
 */
export async function settleSearches(db: Db): Promise<{ winners: number; blacklisted: number }> {
  const out = { winners: 0, blacklisted: 0 };
  try {
    const { data, error } = await db.from('sources').select('id, phrase, place, platform_results').eq('origin', 'daily').eq('status', 'trial').not('phrase', 'is', null);
    if (error) throw new Error(error.message);
    const groups = new Map<string, GroupRow[]>();
    for (const r of (data ?? []) as GroupRow[]) {
      const k = `${r.phrase}|${r.place}`;
      groups.set(k, [...(groups.get(k) ?? []), r]);
    }
    const now = new Date().toISOString();
    for (const [k, rows] of groups) {
      const ids = rows.map((r) => r.id);
      const ran = rows.filter((r) => r.platform_results?.at).length;
      if (rows.some((r) => r.platform_results?.hit)) {
        await db.from('sources').update({ status: 'winner', platforms_searched: ran, last_found_at: now }).in('id', ids);
        out.winners += 1;
        await say(`WINNER (a real lead on at least one platform): ${k.replace('|', ' / ')}.`);
      } else if (ran >= rows.length) {
        await db.from('sources').update({
          status: 'blacklisted', platforms_searched: ran, blacklisted_at: now,
          blacklist_reason: `No real lead on any platform (searched ${ran} of ${rows.length}, 7 day window)`,
        }).in('id', ids);
        out.blacklisted += 1;
        await say(`BLACKLISTED (searched ${ran} of ${rows.length} platforms, no real lead): ${k.replace('|', ' / ')}.`);
      }
    }
  } catch (e) {
    console.error('settleSearches failed', errText(e));
  }
  return out;
}

/** Called at the start of every engine round: writes today's 5 if missing, and in Automatic approves anything waiting. Never throws. */
export async function ensureDailyFive(): Promise<void> {
  try {
    const db = createAdminSupabase();
    await generateDailyFive(db);
    if (await newSearchesAuto(db)) {
      const n = await approveSearches(db);
      if (n > 0) await say(`Automatic: ${n} rows approved and sent to run.`);
    }
  } catch (e) {
    console.error('daily five failed', errText(e));
    await say(`could not write today's searches (${errText(e)}).`);
  }
}
