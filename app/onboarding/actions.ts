"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { NICHES, AREAS, SITE } from "@/lib/site";
import { nicheLimitFor } from "@/lib/plan";

// Fix (feature 022): saving used to run in the browser and needed Clerk's client side user to be loaded.
// On some phones it never loaded, so Finish only said "We are still loading your account".
// Now the save runs on the server, where the signed-in user is already known from the session.
// Handoff 94: two writes now, profiles then onboarding_completed = true. The lead type and email alert answers were removed
// (nothing used them, and no email is sent yet). The unused columns budget_min, budget_max, sells, business_name and lead_type are never written.
// Feature 099: the niche limit (Free = 1, admin = any) is enforced HERE, on the server, so calling this action directly cannot add more.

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

  // Never trust the browser: keep only known values, once each.
  const nicheNames = NICHES.map((n) => n.name);
  const niches = [...new Set((Array.isArray(input?.niches) ? input.niches : []).filter((n) => nicheNames.includes(n)))];
  if (niches.length === 0) return { ok: false, error: "Pick at least one niche to continue." };
  const limit = nicheLimitFor(userId);
  if (niches.length > limit) {
    return { ok: false, error: `Free accounts follow ${limit} niche${limit === 1 ? "" : "s"}. Pick one to continue.` };
  }
  const areas = (Array.isArray(input?.areas) ? input.areas : []).filter((a) => AREAS.includes(a));
  const temperature = input?.temperature === "hot" ? "hot" : "hot_warm";

  let email: string | null = null;
  try {
    const user = await currentUser();
    email = user?.primaryEmailAddress?.emailAddress ?? null;
  } catch {}

  const supabase = await createServerSupabase();
  const now = new Date().toISOString();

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
