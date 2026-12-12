// Feature 069: which dates one X search covers. The X search returns at most about 10 sampled posts per call, so the same query
// over different date slices finds different posts. A query moves to the next slice each time it runs.
// (Before this, every search after 2026-12-12 covered only the current day.)
const DAY = 86_400_000;
const SLICES: [number, number][] = [[1, 0], [3, 2], [6, 4]]; // [days back for from_date, days back for to_date]

export function xWindow(tries: number, now: Date): { from: string; to: string } {
  const [a, b] = SLICES[Math.abs(tries) % SLICES.length];
  const ymd = (days: number) => new Date(now.getTime() - days * DAY).toISOString().slice(0, 10);
  return { from: ymd(a), to: ymd(b) };
}
