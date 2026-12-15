// Feature 085a: plans. Free accounts can follow 1 niche, pro accounts any number.
// The real lock is in the database (trigger profiles_enforce_plan) and in app/onboarding/actions.ts.
// The onboarding screen only mirrors it so people are told before they tap Finish.
// Pro cannot be bought yet: an owner switches an account to pro by setting profiles.plan = 'pro' in Supabase.
export type Plan = "free" | "pro";

export const FREE_NICHE_LIMIT = 1;

export function nicheLimit(plan: Plan): number {
  return plan === "pro" ? Number.POSITIVE_INFINITY : FREE_NICHE_LIMIT;
}
