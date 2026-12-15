// Feature 113 (110d): what a confirmed payment gives. Pure functions, so they are tested.
import { BUSINESS_DAYS, BUSINESS_PRICE_KOBO, PRO_DAYS, PRO_PRICE_KOBO, type Plan } from "./plans";

export type PaidPlan = "pro" | "business";

// Old payments carry plan "pro". Anything that is not "business" is treated as Pro.
export function paidPlan(value: unknown): PaidPlan {
  return value === "business" ? "business" : "pro";
}

export function priceKobo(plan: PaidPlan): number {
  return plan === "business" ? BUSINESS_PRICE_KOBO : PRO_PRICE_KOBO;
}

const DAY = 24 * 60 * 60 * 1000;

// Time still left is never lost: the new days start after the current end date.
//  * A plan with no end date (set by hand) is left as it is.
//  * Pro paid while Business is running keeps Business and adds the same money's worth of Business days.
export function applyPayment(
  current: { plan: Plan | string | null; expiresAt: string | null },
  bought: PaidPlan,
  now: number = Date.now()
): { plan: PaidPlan; expiresAt: string | null } {
  const paid = current.plan === "pro" || current.plan === "business" ? current.plan : null;
  if (paid && !current.expiresAt) return { plan: paid, expiresAt: null };
  const end = paid && current.expiresAt ? new Date(current.expiresAt).getTime() : 0;
  const start = Math.max(now, end);
  const keepBusiness = bought === "pro" && paid === "business" && end > now;
  const plan: PaidPlan = keepBusiness ? "business" : bought;
  const days = keepBusiness
    ? Math.floor((BUSINESS_DAYS * PRO_PRICE_KOBO) / BUSINESS_PRICE_KOBO)
    : bought === "business" ? BUSINESS_DAYS : PRO_DAYS;
  return { plan, expiresAt: new Date(start + days * DAY).toISOString() };
}
