"use server";

import { auth } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminId } from "@/lib/admin";
import { NICHES, AREAS } from "@/lib/site";
import { needsOnboarding } from "@/lib/onboarding-gate";
import { cleanPreferences, preferenceNicheLimit, type PreferencesInput } from "@/lib/niche-settings";

// Feature 109e (Handoff 108, chunk 5): saves the lead preferences from Settings. It replaces saveOnboarding for editing.
// Differences from the old action, on purpose:
//  * UPDATE only, never an upsert: it can not create a profile, so it can not be used to skip the onboarding.
//  * Refused unless onboarding is finished and a plan is chosen (the same rule as the dashboard gate).
//  * It never touches onboarding_completed, the plan, the plan dates or the step.
//  * The niche limit comes from the saved plan in the database, never from the browser. The database trigger checks it again.
export type SavePreferencesResult = { ok: true } | { ok: false; error: string };

export async function savePreferences(input: PreferencesInput): Promise<SavePreferencesResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };

  const supabase = await createServerSupabase();
  const { data: p, error } = await supabase
    .from("profiles")
    .select("plan, plan_expires_at, onboarding_step, plan_chosen_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { ok: false, error: "We could not load your account. Check your connection and try again." };
  if (!p || needsOnboarding(p)) return { ok: false, error: "Finish setting up your account first." };

  const limit = preferenceNicheLimit(p.plan, p.plan_expires_at, isAdminId(userId));
  const cleaned = cleanPreferences(input, {
    limit,
    nicheNames: NICHES.map((n) => n.name),
    areaNames: AREAS,
  });
  if (!cleaned.ok) return cleaned;

  const { niches, areas, temperature } = cleaned.value;
  try {
    const saved = await supabase
      .from("profiles")
      .update({ niches, neighborhoods: areas, temperature, updated_at: new Date().toISOString() })
      .eq("user_id", userId);
    if (saved.error) throw saved.error;
    return { ok: true };
  } catch (e) {
    console.error("savePreferences failed", e);
    return { ok: false, error: "We could not save your changes. Check your connection and tap Save again." };
  }
}
