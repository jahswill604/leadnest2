// Feature 084b (part 1). The plain helpers of the search runner: its saved state, and reading a poster's profile from a post address. No database, no network.
// The runner itself (catchall-run.ts) keeps this state in public.engine_kv under the key `search_run`.
import { newBudget, type SearchBudget } from './catchall-budget-calc';
import { emptyTally, platformOf, realUrl, type Tally } from './catchall-calc';

export const STATE_KEY = 'search_run';
export const MAX_RUNS = 30; // how many finished steps are kept for the comparison box (084f)

/** One finished step, kept so the owner can compare the search engine with the agent after about 5 runs of each. */
export type RunRecord = { at: string; searched: number; credits: number; real: number; unclear: number };
export type SearchState = {
  budget: SearchBudget;
  totals: Tally; // everything since the engine first ran
  runs: RunRecord[];
  note: string | null; // the last thing written to the live log about resting or the cap, so it is not repeated on every tick
};

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Reads the saved state. Anything missing or broken falls back to a fresh start (today's cap, nothing spent). */
export function parseState(raw: unknown, now: Date, cap: number): SearchState {
  const fresh: SearchState = { budget: newBudget(now, cap), totals: emptyTally(), runs: [], note: null };
  if (!isObj(raw)) return fresh;
  const b = isObj(raw.budget) ? raw.budget : null;
  if (!b || typeof b.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.day)) return fresh;
  const t = isObj(raw.totals) ? raw.totals : {};
  const totals = emptyTally();
  for (const k of Object.keys(totals) as (keyof Tally)[]) totals[k] = num(t[k]);
  const runs = (Array.isArray(raw.runs) ? raw.runs : []).filter(isObj).map((r) => ({
    at: typeof r.at === 'string' ? r.at : '', searched: num(r.searched), credits: num(r.credits), real: num(r.real), unclear: num(r.unclear),
  })).slice(-MAX_RUNS);
  return {
    budget: {
      day: b.day,
      pot: Math.max(0, num(b.pot)),
      spentToday: Math.max(0, num(b.spentToday)),
      pausedUntil: typeof b.pausedUntil === 'string' ? b.pausedUntil : null,
      why: typeof b.why === 'string' ? b.why : null,
    },
    totals,
    runs,
    note: typeof raw.note === 'string' ? raw.note : null,
  };
}

export function addTally(a: Tally, b: Tally): Tally {
  const out = emptyTally();
  for (const k of Object.keys(out) as (keyof Tally)[]) out[k] = a[k] + b[k];
  return out;
}

export function addRun(runs: RunRecord[], r: RunRecord): RunRecord[] {
  return [...runs, r].slice(-MAX_RUNS);
}

/** The name stored in leads.source: the site, like the other engines write it (instagram.com, tiktok.com). */
export function siteOf(platform: string): string {
  if (platform.includes('.')) return platform;
  if (platform === 'threads') return 'threads.net';
  if (platform === 'web') return 'web';
  return `${platform}.com`;
}

const IG_NOT_PROFILE = new Set(['p', 'reel', 'reels', 'tv', 'explore', 'stories', 'accounts', 'tags', 'directory']);

/** The poster's profile, read from the post address when it holds one. Null when it does not (the post address itself is then the contact). */
export function profileOf(url: string): { profile: string; handle: string } | null {
  let u: URL;
  try { u = new URL(realUrl(url)); } catch { return null; }
  const name = platformOf(url);
  const first = u.pathname.split('/').filter(Boolean);
  if (name === 'tiktok') {
    const h = first[0]?.match(/^@([A-Za-z0-9._]{1,30})$/)?.[1];
    return h ? { profile: `https://www.tiktok.com/@${h}`, handle: h } : null;
  }
  if (name === 'threads') {
    const h = first[0]?.match(/^@([A-Za-z0-9._]{1,30})$/)?.[1];
    return h ? { profile: `https://www.threads.net/@${h}`, handle: h } : null;
  }
  if (name === 'instagram') {
    const h = first[0];
    return h && !IG_NOT_PROFILE.has(h) && /^[A-Za-z0-9._]{1,30}$/.test(h) ? { profile: `https://www.instagram.com/${h}/`, handle: h } : null;
  }
  if (name === 'x') {
    const h = first[0];
    return h && first[1] === 'status' && /^[A-Za-z0-9_]{1,15}$/.test(h) ? { profile: `https://x.com/${h}`, handle: h } : null;
  }
  return null;
}
