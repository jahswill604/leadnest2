import { isTrialPlan } from "./plans";

// Feature 109d (Handoff 108, chunk 4): the rules for the blocking gate and for the "no leads yet" screen. Pure functions, so they are tested.

// The dashboard is open only to a person who finished the new onboarding (step 5) AND has chosen a plan (the free trial or Pro).
// It does NOT use onboarding_completed: every account, new or old, goes through the new steps once.
// No profile row at all also counts as "not finished". A failed read is handled by the caller (it fails open, as before).
export type GateProfile = { onboarding_step?: number | null; plan_chosen_at?: string | null } | null | undefined;

export function needsOnboarding(p: GateProfile): boolean {
  if (!p) return true;
  return p.onboarding_step !== 5 || !p.plan_chosen_at;
}

// Whole days left on a running free trial (rounded up, so the last day says 1). null = not a running trial
// (a paid Pro, the owner with no end date, a free account, or a trial that has ended).
export function trialDaysLeft(
  plan: string | null | undefined,
  trialEndsAt: string | null | undefined,
  expiresAt: string | null | undefined,
  now: number = Date.now()
): number | null {
  if (plan !== "pro" || !expiresAt) return null;
  if (!isTrialPlan(trialEndsAt, expiresAt)) return null;
  const left = new Date(expiresAt).getTime() - now;
  if (!(left > 0)) return null;
  return Math.ceil(left / (24 * 60 * 60 * 1000));
}
