"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminId } from "@/lib/admin";
import { NICHES, AREAS, SITE } from "@/lib/site";
import { effectivePlan, nicheLimit, type Plan } from "@/lib/plans";

// Fix (feature 022): saving used to run in the browser and needed Clerk's client side user to be loaded.
// On some phones it never loaded, so Finish only said "We are still loading your account".
// Now the save runs on the server, where the signed-in user is already known from the session.
// Handoff 94: two writes now, profiles then onboarding_completed = true. The lead type and email alert answers were removed
// (nothing used them, and no email is sent yet). The unused columns budget_min, budget_max, sells, business_name and lead_type are never written.
// Feature 085a: free accounts can save 1 niche. The plan is read from the database, never from the browser.
// Feature 099: the owner account (ADMIN_USER_IDS) is always Pro. The plan is set with the admin client because signed-in users can never change their own plan.
// Feature 108: a person with no profile yet starts the 14-day trial (Pro, up to 3 niches). The database trigger sets the dates.

type Input = {
  niches: string[];
  areas: string[];
  temperature: "hot" | "hot_warm";
};

export type SaveResult = { ok: true } | { ok: false; error: string };

const WINDOW_DAYS = 28;

export async function saveOnboarding(input: Input): Promise<SaveResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };

  // Never trust the browser: keep only known values.
  const nicheNames = NICHES.map((n) => n.name);
  const niches = (Array.isArray(input?.niches) ? input.niches : []).filter((n) => nicheNames.includes(n));
  if (niches.length === 0) return { ok: false, error: "Pick at least one niche to continue." };
  const areas = (Array.isArray(input?.areas) ? input.areas : []).filter((a) => AREAS.includes(a));
  const temperature = input?.temperature === "hot" ? "hot" : "hot_warm";

  let email: string | null = null;
  try {
    const user = await currentUser();
    email = user?.primaryEmailAddress?.emailAddress ?? null;
  } catch {}

  // Owner account: make sure it is Pro before the limit is checked.
  if (isAdminId(userId)) {
    try {
      const made = await createAdminSupabase()
        .from("profiles")
        .upsert({ user_id: userId, plan: "pro" }, { onConflict: "user_id" });
      if (made.error) console.error("admin plan set failed", made.error);
    } catch (e) {
      console.error("admin plan set failed", e);
    }
  }

  const supabase = await createServerSupabase();
  const now = new Date().toISOString();

  // The saved plan decides how many niches are allowed.
  // No saved profile yet = the trial is about to start (Pro, 3 niches). A failed read counts as free (the database checks again anyway).
  let plan: Plan = "free";
  let noEnd = false;
  try {
    const { data, error } = await supabase.from("profiles").select("plan, plan_expires_at").maybeSingle();
    if (!error) {
      if (!data) plan = "pro";
      else {
        plan = effectivePlan(data.plan, data.plan_expires_at);
        noEnd = data.plan === "pro" && !data.plan_expires_at;
      }
    }
  } catch {}
  const limit = nicheLimit(plan, noEnd);
  if (niches.length > limit) {
    return {
      ok: false,
      error:
        plan === "pro"
          ? `Pro includes up to ${limit} niches. Please pick ${limit} or fewer.`
          : "Your plan includes 1 niche. Pick one niche, or pay for Pro to follow up to 3.",
    };
  }

  try {
    // 1. Profile first.
    const profile = await supabase.from("profiles").upsert(
      {
        user_id: userId,
        email,
        niches,
        city: SITE.city,
        neighborhoods: areas,
        temperature,
        window_days: WINDOW_DAYS,
        updated_at: now,
      },
      { onConflict: "user_id" }
    );
    if (profile.error) throw profile.error;

    // 2. Only now mark onboarding as done, so a failed save never leaves a half-finished profile marked complete.
    const done = await supabase
      .from("profiles")
      .update({ onboarding_completed: true, updated_at: now })
      .eq("user_id", userId);
    if (done.error) throw done.error;

    return { ok: true };
  } catch (e) {
    console.error("saveOnboarding failed", e);
    return { ok: false, error: "We could not save your answers. Check your connection and tap Finish again." };
  }
}
