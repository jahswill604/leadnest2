"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { NICHES, AREAS, SITE } from "@/lib/site";

// Fix (feature 022): saving used to run in the browser and needed Clerk's client side user to be loaded.
// On some phones it never loaded, so Finish only said "We are still loading your account".
// Now the save runs on the server, where the signed-in user is already known from the session.
// Same three writes as before: profiles, then the email row in alert_preferences, then onboarding_completed = true.
// The unused columns budget_min, budget_max, sells and business_name are never written.

type Input = {
  niches: string[];
  leadType: "looking" | "agent" | "both";
  areas: string[];
  temperature: "hot" | "hot_warm";
  emailOn: boolean;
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
  const leadType = ["looking", "agent", "both"].includes(input?.leadType) ? input.leadType : "looking";
  const temperature = input?.temperature === "hot" ? "hot" : "hot_warm";
  const emailOn = input?.emailOn === true;

  let email: string | null = null;
  try {
    const user = await currentUser();
    email = user?.primaryEmailAddress?.emailAddress ?? null;
  } catch {}

  const supabase = await createServerSupabase();
  const now = new Date().toISOString();

  try {
    // 1. Profile first: alert_preferences points to it.
    const profile = await supabase.from("profiles").upsert(
      {
        user_id: userId,
        email,
        niches,
        city: SITE.city,
        neighborhoods: areas,
        lead_type: leadType,
        temperature,
        window_days: WINDOW_DAYS,
        updated_at: now,
      },
      { onConflict: "user_id" }
    );
    if (profile.error) throw profile.error;

    // 2. Email alerts. The in-app alert has no row: it is always on.
    if (emailOn && email) {
      const alert = await supabase.from("alert_preferences").upsert(
        { user_id: userId, channel: "email", destination: email, enabled: true, updated_at: now },
        { onConflict: "user_id,channel" }
      );
      if (alert.error) throw alert.error;
    } else {
      const off = await supabase
        .from("alert_preferences")
        .update({ enabled: false, updated_at: now })
        .eq("user_id", userId)
        .eq("channel", "email");
      if (off.error) throw off.error;
    }

    // 3. Only now mark onboarding as done, so a failed save never leaves a half-finished profile marked complete.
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
