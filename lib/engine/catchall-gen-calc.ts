// Feature 087. The plain rules for growing the web search's phrase list with Groq. No database, no network, so every rule is tested.
// The one search covers every platform, so these phrases are platform-neutral. The code builds each query as "phrase" "Port Harcourt".
import { phraseToQueries, queryKey } from './x-cycle-calc';
import { OPENER_PREFIX } from './catchall-calc';

export const TOPUP_WANT = 8; // phrases asked from Groq per top-up
export const TOPUP_COOLDOWN_MS = 3 * 3_600_000; // at most one top-up in 3 hours
export const MAX_WAITING_TRIALS = 10; // no top-up while this many new phrases are still waiting for their first search

/** The ask phrase inside a stored query: `"who knows" "Port Harcourt"` gives `who knows`. A bare phrase comes back as it is. */
export function phraseOf(query: string): string {
  const q = query.startsWith(OPENER_PREFIX) ? query.slice(OPENER_PREFIX.length) : query;
  return (q.match(/"([^"]+)"/)?.[1] ?? q).trim();
}

/** True when a top-up may run now: not too soon after the last one, and not while many new phrases still wait. */
export function topUpDue(lastGeneratedAt: string | null, waitingTrials: number, now: Date): boolean {
  if (waitingTrials >= MAX_WAITING_TRIALS) return false;
  return !lastGeneratedAt || now.getTime() - new Date(lastGeneratedAt).getTime() >= TOPUP_COOLDOWN_MS;
}

/** Turns Groq's phrases into new `sources` rows. Keeps only phrases that pass the short-ask rules and are not stored yet (retired ones included). */
export function newOpenerRows(phrases: string[], storedQueries: string[], at: string, limit = TOPUP_WANT) {
  const seen = new Set(storedQueries.map((q) => queryKey(phraseOf(q))));
  const rows: { url: string; platform: string; kind: 'query'; niche: string; status: 'trial'; tries: number; origin: string; generated_at: string }[] = [];
  for (const p of phrases) {
    const q = phraseToQueries([p])[0]; // the first city spelling only: one search per phrase
    if (!q) continue;
    const k = queryKey(phraseOf(q));
    if (seen.has(k)) continue;
    seen.add(k);
    rows.push({ url: `${OPENER_PREFIX}${q}`, platform: 'catchall', kind: 'query', niche: 'Openers', status: 'trial', tries: 0, origin: 'groq', generated_at: at });
    if (rows.length >= limit) break;
  }
  return rows;
}

/** When Groq last wrote phrases for the search. The starting phrases (origin 'seed') do not count, or Groq would wait 3 hours after the very first run. */
export function lastGroqAt(rows: { origin?: string | null; generated_at?: string | null }[]): string | null {
  const times = rows.filter((r) => r.origin === 'groq' && r.generated_at).map((r) => String(r.generated_at));
  return times.sort().pop() ?? null;
}

/** Puts the chosen phrases in the order they were chosen (best first), not in the order the database returned them. */
export function keepOrder<T extends { url: string }>(chosen: { url: string }[], all: T[]): T[] {
  const byUrl = new Map(all.map((r) => [r.url, r] as const));
  return chosen.map((c) => byUrl.get(c.url)).filter((r): r is T => !!r);
}
