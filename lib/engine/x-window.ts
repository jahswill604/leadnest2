// Feature 069: which dates one X search covers. The X search returns at most about 10 sampled posts per call, so before
// 13 December the same query moved through three date slices, one per run.
// Feature 076 (owner decision 2026-12-13): from 13 December every run covers the WHOLE fresh window (7 days) in one call,
// so the range follows the freshness rule (freshness.ts) and no credits go to dates that the age rule would reject.
// In the 13 December X test a 1 day window found 2 posts and a 1 week window found 9 for the same phrase.
import { freshDays, FRESH_ONLY_FROM_MS } from './freshness';

const DAY = 86_400_000;
const SLICES: [number, number][] = [[1, 0], [3, 2], [6, 4]]; // old 28 day rule only: [days back for from_date, days back for to_date]

export function xWindow(tries: number, now: Date): { from: string; to: string } {
  const ymd = (d: number) => new Date(now.getTime() - d * DAY).toISOString().slice(0, 10);
  if (now.getTime() >= FRESH_ONLY_FROM_MS) return { from: ymd(freshDays(now)), to: ymd(0) };
  const [a, b] = SLICES[Math.abs(tries) % SLICES.length];
  return { from: ymd(a), to: ymd(b) };
}
