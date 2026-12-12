// Pure budget maths (no database, no network). Feature 034.
export type KeyInfo = { remaining: number; periodEnd: string | null };
export type Spent = { websites: number; social: number };

export const RESERVE = 0.1; // 10% of every key is never planned for
// Feature 068a: was 0.35 and was not enforced. On 2026-12-12 Market Square took about 74% of the day and left X 355 of 1,378 credits.
// This share is a CAP for the websites bucket (Market Square and the sites job); social (X and other platforms) gets the rest.
// Feature 070c (owner: widen website search to 1,000+ public sources): raised from 0.25 to 0.5.
export const WEBSITES_SHARE = 0.5;
export const FALLBACK_PER_KEY = 30; // used only when Firecrawl cannot be asked how many credits are left
const DAY_MS = 86_400_000;

/** Reads GET /v2/team/credit-usage. Returns null when the answer has no usable number. */
export function parseUsage(json: unknown): KeyInfo | null {
  const d = (json as { data?: { remainingCredits?: unknown; billingPeriodEnd?: unknown } } | null)?.data;
  if (!d || typeof d.remainingCredits !== 'number') return null;
  return { remaining: d.remainingCredits, periodEnd: typeof d.billingPeriodEnd === 'string' ? d.billingPeriodEnd : null };
}

const endOfMonthUtc = (now: Date) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);

/** Days left in a key's billing period, today included, never less than 1. */
export function daysLeft(periodEnd: string | null, now: Date): number {
  let end = periodEnd ? Date.parse(periodEnd) : NaN;
  if (!Number.isFinite(end) || end <= now.getTime()) end = endOfMonthUtc(now);
  return Math.max(1, Math.ceil((end - now.getTime()) / DAY_MS));
}

/** Each key spreads what it has left over the days until its own reset, minus the reserve. Keys add up. */
export function dailyAllowance(infos: KeyInfo[], now: Date, reserve = RESERVE): number {
  let total = 0;
  for (const k of infos) total += (Math.max(0, k.remaining) * (1 - reserve)) / daysLeft(k.periodEnd, now);
  return Math.floor(total);
}

/** Credits each source may still spend today. Websites keep their share reserved until used; social gets the rest. */
export function creditsLeftBySource(allowance: number, spent: Spent, share = WEBSITES_SHARE) {
  const left = allowance - spent.websites - spent.social;
  const reserved = Math.max(0, Math.floor(allowance * share) - spent.websites);
  return { websites: Math.max(0, Math.min(reserved, left)), social: Math.max(0, left - reserved) };
}

/**
 * Feature 055. Extra credits the owner added for one day. Spending uses the day's own allowance first, then the extra,
 * so the extra that is still unused is whatever the spending did not reach. This is what may carry into the next day.
 */
export function unusedBonus(row: { allowance: number; bonus: number }, spentTotal: number): number {
  const usedOfBonus = Math.max(0, spentTotal - Math.max(0, row.allowance));
  return Math.max(0, Math.floor(row.bonus) - usedOfBonus);
}
