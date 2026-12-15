"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminId } from "@/lib/admin";
import { SITE } from "@/lib/site";
import { getNicheOptions } from "@/lib/niche-catalog";
import { getOwnerView } from "@/lib/owner-view";
import { effectivePlan, nicheLimit } from "@/lib/plans";
import { checkAbout, checkText, type AboutInput, type AboutField } from "@/lib/onboarding-fields";
import { DEFAULT_OPEN, checkLocation, groupOpen, type OpenLocation } from "@/lib/locations";

// Feature 109b (Handoff 108, chunk 2): the new onboarding, saved one step at a time on the server.
// Steps: 1 name, 2 about you, 3 choose plan, 4 niches. profiles.onboarding_step holds the furthest step reached,
// so a person who leaves comes back to the same step. It only ever moves forward here (Back on the screen does not lower it).
// Every action reads the signed-in user from the session, never from the browser. The plan, its dates and the trial are never
// written by the browser: the trial starts only through the database function start_trial(), called here with the admin client (feature 109c).
// Needs migrations 20261215050000 and 20261215060000.
// Feature 111 (Handoff 118): step 2 also saves the state and city (business_state, business_city). Needs migration 20261216000000.

export type StepResult =
  | { ok: true }
  | { ok: false; error: string; fields?: Partial<Record<AboutField | "fullName" | "state" | "city", string>> };

const WINDOW_DAYS = 28;
const SAVE_FAILED = "We could not save that. Check your connection and try again.";

type Db = Awaited<ReturnType<typeof createServerSupabase>>;

async function who() {
  const { userId } = await auth();
  return userId;
}

// A person with no profile row yet gets one with the same defaults the old onboarding used. An existing row is never changed.
async function ensureProfile(db: Db, userId: string) {
  let email: string | null = null;
  try {
    const user = await currentUser();
    email = user?.primaryEmailAddress?.emailAddress ?? null;
  } catch {}
  const made = await db.from("profiles").upsert(
    { user_id: userId, email, city: SITE.city, temperature: "hot_warm", window_days: WINDOW_DAYS },
    { onConflict: "user_id", ignoreDuplicates: true }
  );
  if (made.error) throw made.error;
}

// Saves some columns and moves the saved step forward to at least `step`.
async function save(db: Db, userId: string, step: number, patch: Record<string, unknown>) {
  const cur = await db.from("profiles").select("onboarding_step").eq("user_id", userId).maybeSingle();
  if (cur.error) throw cur.error;
  const reached = Math.max(cur.data?.onboarding_step ?? 1, step);
  const done = await db
    .from("profiles")
    .update({ ...patch, onboarding_step: reached, updated_at: new Date().toISOString() })
    .eq("user_id", userId);
  if (done.error) throw done.error;
}

// Feature 111: the open places from the table. If it can not be read or is empty, only Port Harcourt is open.
async function readOpen(db: Db): Promise<OpenLocation[]> {
  const r = await db.from("open_locations").select("state, city");
  if (r.error) {
    console.error("open_locations read failed", r.error);
    return DEFAULT_OPEN;
  }
  const grouped = groupOpen(r.data);
  return grouped.length > 0 ? grouped : DEFAULT_OPEN;
}

export async function saveName(input: { fullName?: unknown }): Promise<StepResult> {
  const userId = await who();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };
  const name = checkText(input?.fullName, "your name");
  if (!name.ok) return { ok: false, error: name.error, fields: { fullName: name.error } };
  try {
    const db = await createServerSupabase();
    await ensureProfile(db, userId);
    await save(db, userId, 2, { full_name: name.value });
    return { ok: true };
  } catch (e) {
    console.error("saveName failed", e);
    return { ok: false, error: SAVE_FAILED };
  }
}

// Step 2. The state and city are checked here against the open places (checkLocation). A normal user is saved with their own login.
// The owner may pick any place, so the owner's place is saved with the admin client; the database trigger lets only the server do that.
// profiles.city is never touched: it stays the lead filter city (Port Harcourt).
export async function saveAbout(input: AboutInput & { state?: unknown; city?: unknown }): Promise<StepResult> {
  const userId = await who();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };
  const owner = isAdminId(userId);
  try {
    const userDb = await createServerSupabase();
    const open = await readOpen(userDb);
    const r = checkAbout(input ?? {});
    const loc = checkLocation(input?.state, input?.city, open, owner);
    if (!r.ok || !loc.ok) {
      const fields: Partial<Record<AboutField | "state" | "city", string>> = r.ok ? {} : { ...r.errors };
      if (!loc.ok) fields[loc.field] = loc.error;
      return { ok: false, error: "Please fix the highlighted answers.", fields };
    }
    const v = r.values;
    const row = await userDb.from("profiles").select("full_name").eq("user_id", userId).maybeSingle();
    if (row.error) throw row.error;
    if (!row.data?.full_name) return { ok: false, error: "Please add your name first." };
    const db: Db = owner ? (createAdminSupabase() as unknown as Db) : userDb;
    await save(db, userId, 3, {
      business_name: v.businessName,
      business_state: loc.state,
      business_city: loc.city,
      business_area: v.area,
      phone: v.phone,
      instagram_url: v.instagram,
      x_url: v.x,
      facebook_url: v.facebook,
      tiktok_url: v.tiktok,
      website_url: v.website,
    });
    return { ok: true };
  } catch (e) {
    // The database refused a place that is not open (someone skipped the screen).
    if ((e as { code?: string } | null)?.code === "23514" && /not open yet/i.test((e as { message?: string }).message ?? "")) {
      return {
        ok: false,
        error: "That place is not open yet.",
        fields: { state: "That place is not open yet. Pick one from the list." },
      };
    }
    console.error("saveAbout failed", e);
    return { ok: false, error: SAVE_FAILED };
  }
}

// Step 3, the free trial card (feature 109c). The trial itself is started by the database function start_trial(), which uses the
// database clock, refuses a second trial and refuses a person who is already on Pro. Only the server (admin client) may call it.
// The person must have finished steps 1 and 2 first, so a trial is never started for an empty profile.
// On success the saved step moves to 4, so the person lands on the niches screen even if they leave and come back.
export async function startTrial(): Promise<StepResult> {
  const userId = await who();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };

  try {
    const db = await createServerSupabase();
    const row = await db
      .from("profiles")
      .select("onboarding_step, plan_chosen_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (row.error) throw row.error;
    if (!row.data || (row.data.onboarding_step ?? 1) < 3) {
      return { ok: false, error: "Please finish the first two steps before choosing your plan." };
    }
    // A plan was already chosen (trial started, or Pro paid): nothing to start, just move on.
    if (row.data.plan_chosen_at) {
      await save(db, userId, 4, {});
      return { ok: true };
    }
  } catch (e) {
    console.error("startTrial read failed", e);
    return { ok: false, error: SAVE_FAILED };
  }

  try {
    const started = await createAdminSupabase().rpc("start_trial", { p_user_id: userId });
    if (started.error) {
      // start_trial refuses with a check violation when the trial was used before, or the account is already on Pro.
      if (started.error.code === "23514") {
        if (/already on Pro/i.test(started.error.message ?? "")) {
          return { ok: false, error: "Your account is already on Pro. Tap Continue to choose your niches." };
        }
        return { ok: false, error: "This account has already used its free trial. Pay for Pro to continue." };
      }
      throw started.error;
    }
  } catch (e) {
    console.error("startTrial failed", e);
    return { ok: false, error: "We could not start your free trial. Check your connection and try again." };
  }

  // The trial is running. If saving the step fails, the person only needs to tap Continue on the next screen load.
  try {
    const db = await createServerSupabase();
    await save(db, userId, 4, {});
  } catch (e) {
    console.error("startTrial: trial started but the step was not saved", e);
    return { ok: false, error: "Your free trial has started. Refresh this page and tap Continue." };
  }
  return { ok: true };
}

// Step 3 to step 4. Only allowed once a plan has been chosen (the free trial or Pro). plan_chosen_at is set by the server only.
// Used when the person comes back after paying for Pro, or reloads after the trial started.
export async function continueFromPlan(): Promise<StepResult> {
  const userId = await who();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };
  try {
    const db = await createServerSupabase();
    const row = await db.from("profiles").select("plan_chosen_at").eq("user_id", userId).maybeSingle();
    if (row.error) throw row.error;
    if (!row.data?.plan_chosen_at) return { ok: false, error: "Choose the free trial or Pro to continue." };
    await save(db, userId, 4, {});
    return { ok: true };
  } catch (e) {
    console.error("continueFromPlan failed", e);
    return { ok: false, error: SAVE_FAILED };
  }
}

// Step 4: the niches. This finishes onboarding. The database refuses step 5 unless every answer, the plan choice and 1 to 3 niches are there.
export async function saveNiches(input: { niches?: unknown }): Promise<StepResult> {
  const userId = await who();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };

  // Never trust the browser: keep only known niche names, once each.
  const view = await getOwnerView(userId);
  const known = (await getNicheOptions(view.allNiches)).map((n) => n.name);
  const picked = Array.isArray(input?.niches) ? (input.niches as unknown[]) : [];
  const niches = Array.from(new Set(picked.filter((n): n is string => typeof n === "string" && known.includes(n))));
  if (niches.length === 0) return { ok: false, error: "Pick at least one niche to continue." };

  // Owner account: make sure it is Pro before the limit is checked (the server stamps the plan choice).
  const admin = isAdminId(userId);
  if (admin) {
    try {
      const made = await createAdminSupabase().from("profiles").upsert({ user_id: userId, plan: "pro" }, { onConflict: "user_id" });
      if (made.error) console.error("admin plan set failed", made.error);
    } catch (e) {
      console.error("admin plan set failed", e);
    }
  }

  try {
    const db = await createServerSupabase();
    const row = await db
      .from("profiles")
      .select("plan, plan_expires_at, plan_chosen_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (row.error) throw row.error;
    if (!row.data?.plan_chosen_at) return { ok: false, error: "Choose the free trial or Pro first." };

    const plan = effectivePlan(row.data.plan, row.data.plan_expires_at);
    const noEnd = admin || (row.data.plan === "pro" && !row.data.plan_expires_at);
    const limit = nicheLimit(plan, noEnd);
    if (niches.length > limit) {
      return {
        ok: false,
        error:
          plan === "pro"
            ? `You can pick up to ${limit} niches. Remove one and try again.`
            : "Your plan includes 1 niche. Pay for Pro to follow up to 3.",
      };
    }

    const now = new Date().toISOString();
    const done = await db
      .from("profiles")
      .update({ niches, onboarding_step: 5, onboarding_completed: true, updated_at: now })
      .eq("user_id", userId);
    if (done.error) {
      if (done.error.code === "23514" && /finished_needs_details/.test(done.error.message ?? "")) {
        return { ok: false, error: "Some of your details are missing. Tap Back and fill in every step." };
      }
      throw done.error;
    }
    return { ok: true };
  } catch (e) {
    console.error("saveNiches failed", e);
    return { ok: false, error: "We could not save your niches. Check your connection and tap Finish again." };
  }
}
