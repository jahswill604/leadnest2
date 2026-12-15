// Feature 085a: plans. Free accounts can follow 1 niche.
// The real lock is in the database (trigger profiles_enforce_plan) and in app/onboarding/actions.ts.
// The onboarding screen only mirrors it so people are told before they tap Finish.
// Feature 105: Pro can be bought with Paystack. A paid Pro has an end date (profiles.plan_expires_at).
// No end date means the owner set the plan by hand in Supabase, and it never runs out (any number of niches).
// Feature 109 (replaces the automatic trial of feature 108): NO account starts a trial by itself any more. Every account, new or old,
// must choose on the plan step of onboarding: the 14-day free trial (the database function start_trial(), called by the server) or Pro (Paystack).
// A trial is plan 'pro' with an end date, and one trial per account, ever. Pro with an end date = 3 niches.
// Feature 110b: a third plan, Business: any number of niches. Like Pro it has an end date when paid (Paystack comes in 110d).
// The owner account (ADMIN_USER_IDS) is not a plan: it is unlimited in the code and Pro with no end date in the database.
export type Plan = "free" | "pro" | "business";

export const FREE_NICHE_LIMIT = 1;
export const PRO_NICHE_LIMIT = 3;

// Pro price and length. The amount is checked again on the server when Paystack confirms a payment.
export const PRO_PRICE_NAIRA = 5000;
export const PRO_PRICE_KOBO = PRO_PRICE_NAIRA * 100;
export const PRO_DAYS = 30;

// Business price and length (starting price chosen by the owner, 15 Dec 2026). Not used for payments until feature 110d.
export const BUSINESS_PRICE_NAIRA = 10000;
export const BUSINESS_PRICE_KOBO = BUSINESS_PRICE_NAIRA * 100;
export const BUSINESS_DAYS = 30;

// The free trial a person gets when they choose it. The database function start_trial() sets the dates; this number is only for the words on the screens.
export const TRIAL_DAYS = 14;

// Screens take a normal number, so "any number" is shown as 99 (there are far fewer niches than that).
export const SCREEN_NICHE_CAP = 99;
export function screenNicheLimit(limit: number): number {
  return Math.min(limit, SCREEN_NICHE_CAP);
}

// `noEnd` = Pro with no end date (the owner, set by hand): any number of niches.
export function nicheLimit(plan: Plan, noEnd = false): number {
  if (plan === "business") return Number.POSITIVE_INFINITY;
  if (plan === "pro") return noEnd ? Number.POSITIVE_INFINITY : PRO_NICHE_LIMIT;
  return FREE_NICHE_LIMIT;
}

// The plan an account really has right now: Pro or Business only while its time has not ended.
export function effectivePlan(plan: string | null | undefined, expiresAt: string | null | undefined): Plan {
  if (plan !== "pro" && plan !== "business") return "free";
  if (!expiresAt) return plan;
  return new Date(expiresAt).getTime() > Date.now() ? plan : "free";
}

// True for Pro or Business (a paid or trial plan, not the free one).
export function isPaidPlan(plan: Plan): boolean {
  return plan === "pro" || plan === "business";
}

// True for an account whose trial, paid Pro or paid Business has run out. Older Free accounts (plan = 'free') are NOT ended: they are left as they were.
export function proEnded(plan: string | null | undefined, expiresAt: string | null | undefined): boolean {
  if ((plan !== "pro" && plan !== "business") || !expiresAt) return false;
  return new Date(expiresAt).getTime() <= Date.now();
}

// Feature 108b: true while the plan end date is still the trial end date, which means the person has not paid yet.
// start_trial() sets plan_expires_at and trial_ends_at to the same moment. A payment moves plan_expires_at later.
export function isTrialPlan(trialEndsAt: string | null | undefined, expiresAt: string | null | undefined): boolean {
  if (!trialEndsAt || !expiresAt) return false;
  return new Date(expiresAt).getTime() <= new Date(trialEndsAt).getTime();
}
