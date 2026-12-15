// Feature 085a: plans. Free accounts can follow 1 niche, pro accounts any number.
// The real lock is in the database (trigger profiles_enforce_plan) and in app/onboarding/actions.ts.
// The onboarding screen only mirrors it so people are told before they tap Finish.
// Feature 105: Pro can be bought with Paystack. A paid Pro has an end date (profiles.plan_expires_at).
// No end date means the owner set the plan by hand in Supabase, and it never runs out.
export type Plan = "free" | "pro";

export const FREE_NICHE_LIMIT = 1;

// Pro price and length. The amount is checked again on the server when Paystack confirms a payment.
export const PRO_PRICE_NAIRA = 5000;
export const PRO_PRICE_KOBO = PRO_PRICE_NAIRA * 100;
export const PRO_DAYS = 30;

export function nicheLimit(plan: Plan): number {
  return plan === "pro" ? Number.POSITIVE_INFINITY : FREE_NICHE_LIMIT;
}

// The plan an account really has right now: Pro only while its paid time has not ended.
export function effectivePlan(plan: string | null | undefined, expiresAt: string | null | undefined): Plan {
  if (plan !== "pro") return "free";
  if (!expiresAt) return "pro";
  return new Date(expiresAt).getTime() > Date.now() ? "pro" : "free";
}
