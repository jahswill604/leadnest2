import { effectivePlan, nicheLimit } from "./plans";

// Feature 109e (Handoff 108, chunk 5): the rules for editing lead preferences (niches, neighborhoods, lead strength) from Settings.
// Pure functions, so they are tested. The real lock is still the database (trigger profiles_enforce_plan and the step 5 check);
// this only gives the person a clear message first.
export type Temperature = "hot" | "hot_warm";
export type PreferencesInput = { niches: string[]; areas: string[]; temperature: Temperature };
export type CleanResult = { ok: true; value: PreferencesInput } | { ok: false; error: string };

// How many niches a person can save right now (feature 110b). Free (or an ended plan) 1; trial or paid Pro 3;
// Business any number; the owner account any number; Pro with no end date (set by hand) any number.
// "Any number" is Infinity here: screens use screenNicheLimit() from ./plans.
export function preferenceNicheLimit(
  plan: string | null | undefined,
  expiresAt: string | null | undefined,
  admin: boolean
): number {
  if (admin) return Number.POSITIVE_INFINITY;
  return nicheLimit(effectivePlan(plan, expiresAt), plan === "pro" && !expiresAt);
}

// Keep only known values, once each, in the order given.
function keepKnown(value: unknown, allowed: readonly string[]): string[] {
  const out: string[] = [];
  if (Array.isArray(value)) {
    for (const x of value) {
      if (typeof x === "string" && allowed.includes(x) && !out.includes(x)) out.push(x);
    }
  }
  return out;
}

// Never trust the browser: clean the answers and check the niche count against the limit.
export function cleanPreferences(
  input: unknown,
  o: { limit: number; nicheNames: readonly string[]; areaNames: readonly string[] }
): CleanResult {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const niches = keepKnown(raw.niches, o.nicheNames);
  const areas = keepKnown(raw.areas, o.areaNames);
  const temperature: Temperature = raw.temperature === "hot" ? "hot" : "hot_warm";
  if (niches.length === 0) return { ok: false, error: "Pick at least one niche to continue." };
  if (niches.length > o.limit) {
    return {
      ok: false,
      error:
        o.limit <= 1
          ? "Your plan includes 1 niche. Pick one niche, or upgrade to follow more."
          : `Pro includes up to ${o.limit} niches. Please pick ${o.limit} or fewer, or upgrade to Business for any number.`,
    };
  }
  return { ok: true, value: { niches, areas, temperature } };
}
