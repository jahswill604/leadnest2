// Feature 069: which dates one X search covers. The X search returns at most about 10 sampled posts per call, so the same query
// over different date slices finds different posts. A query moves to the next slice each time it runs.
// Owner decision 2026-12-12: slices follow the freshness rule (freshness.ts). With a 24 hour window only the newest slice is used,
// because older slices would return posts that the age rule rejects and the credits would be wasted.
import { freshDays } from './freshness';

const DAY = 86_400_000;
const SLICES: [number, number][] = [[1, 0], [3, 2], [6, 4]]; // [days back for from_date, days back for to_date]

export function xWindow(tries: number, now: Date): { from: string; to: string } {
  const days = freshDays(now);
  const allowed = SLICES.filter(([a]) => a <= days);
  const slices = allowed.length ? allowed : [SLICES[0]];
  const [a, b] = slices[Math.abs(tries) % slices.length];
  const ymd = (d: number) => new Date(now.getTime() - d * DAY).toISOString().slice(0, 10);
  return { from: ymd(a), to: ymd(b) };
}
