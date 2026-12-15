import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import AppHeader from "@/components/AppHeader";
import OnboardingFlow, { type FlowInitial, type PayState } from "@/components/OnboardingFlow";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminId } from "@/lib/admin";
import { getNicheOptions } from "@/lib/niche-catalog";
import { getOwnerView } from "@/lib/owner-view";
import { effectivePlan, nicheLimit } from "@/lib/plans";
import { needsOnboarding } from "@/lib/onboarding-gate";
import { DEFAULT_OPEN, groupOpen } from "@/lib/locations";

export const metadata = { title: "Set up your leads" };
export const dynamic = "force-dynamic";

// Feature 109b (Handoff 108, chunk 2): the new onboarding flow lives here (components/OnboardingFlow.tsx).
//  * Onboarding NOT finished (step below 5, no plan chosen, or no profile): the new 4 step flow.
//    This includes people who finished the old onboarding before: they go through the new steps once, with their niches pre-selected.
//  * Onboarding finished (step 5 AND a chosen plan): there is nothing to set up here any more. Feature 109e (Handoff 108, chunk 5): the person is
//    sent to the preferences editor in Settings (/dashboard/settings/preferences). The old three step wizard is no longer used.
// Feature 109d fix (Handoff 113): this page uses the SAME rule as the dashboard gate (needsOnboarding), so the two can never disagree and loop.
// A profile at step 5 with no chosen plan (the database refuses this, so it is only a safety guard) opens the new flow at the plan step.
// If the profile can not be read, nothing is guessed: the person is told to refresh (no one skips the steps by a failed read).
// Feature 109c: Paystack sends the person back here with ?pay=done after paying (or ?pay=unavailable / ?pay=error if the payment could not start).
// The query only changes what the screen SAYS: the plan itself is only ever set by the Paystack webhook, which the page reads from the database.
// Feature 111 (Handoff 118): step 2 has a state and city dropdown. The open places come from the table open_locations (Port Harcourt if it can not be read).
// The saved state and city are read in their own query, so if migration 20261216000000 is not applied yet the page still opens (the two stay empty).
export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ pay?: string | string[] }> }) {
  const { userId } = await auth();
  const query = await searchParams;
  const rawPay = Array.isArray(query?.pay) ? query.pay[0] : query?.pay;
  const pay: PayState = rawPay === "done" || rawPay === "unavailable" || rawPay === "error" ? rawPay : null;

  const supabase = await createServerSupabase();
  const { data: p, error } = await supabase
    .from("profiles")
    .select(
      "niches, neighborhoods, temperature, onboarding_step, plan, plan_expires_at, plan_chosen_at, full_name, business_name, business_area, phone, instagram_url, x_url, facebook_url, tiktok_url, website_url"
    )
    .eq("user_id", userId ?? "")
    .maybeSingle();

  if (error) {
    console.error("onboarding profile read failed", error);
    return (
      <>
        <AppHeader />
        <main className="container app-main">
          <h1 className="wizard-q">We could not load your setup</h1>
          <p className="app-sub">Check your connection and refresh this page.</p>
        </main>
      </>
    );
  }

  // Finished onboarding: edit preferences in Settings instead.
  if (p && !needsOnboarding(p)) redirect("/dashboard/settings/preferences");

  // Feature 099: the owner account is always Pro, with no limit.
  const admin = isAdminId(userId);
  const noEnd = admin || (p?.plan === "pro" && !p?.plan_expires_at);
  const view = await getOwnerView(userId);
  const nicheOptions = await getNicheOptions(view.allNiches);
  const known = nicheOptions.map((n) => n.name);
  const savedNiches = ((p?.niches ?? []) as string[]).filter((n) => known.includes(n));

  // Feature 111: the open places, and the state and city this person saved before (if any).
  const openRes = await supabase.from("open_locations").select("state, city");
  if (openRes.error) console.error("open_locations read failed", openRes.error);
  const grouped = openRes.error ? [] : groupOpen(openRes.data);
  const openLocations = grouped.length > 0 ? grouped : DEFAULT_OPEN;
  const locRes = await supabase
    .from("profiles")
    .select("business_state, business_city")
    .eq("user_id", userId ?? "")
    .maybeSingle();
  if (locRes.error) console.error("onboarding location read failed", locRes.error);
  const savedState = locRes.error ? "" : locRes.data?.business_state ?? "";
  const savedCity = locRes.error ? "" : locRes.data?.business_city ?? "";

  // Niche limit for step 4: owner any number; once a plan is chosen its own limit (trial or paid Pro 3); before that 3.
  const maxNiches = Math.min(
    p?.plan_chosen_at ? nicheLimit(effectivePlan(p.plan, p.plan_expires_at), noEnd) : admin ? Number.POSITIVE_INFINITY : 3,
    99
  );
  // Step 5 without a chosen plan goes back to the plan step (3); otherwise the saved step (the flow keeps it between 1 and 4).
  const savedStep = p?.onboarding_step ?? 1;
  const initial: FlowInitial = {
    step: savedStep >= 5 && !p?.plan_chosen_at ? 3 : savedStep,
    fullName: p?.full_name ?? "",
    businessName: p?.business_name ?? "",
    state: savedState,
    city: savedCity,
    area: p?.business_area ?? "",
    phone: p?.phone ?? "",
    instagram: p?.instagram_url ?? "",
    x: p?.x_url ?? "",
    facebook: p?.facebook_url ?? "",
    tiktok: p?.tiktok_url ?? "",
    website: p?.website_url ?? "",
    niches: savedNiches,
    planChosen: !!p?.plan_chosen_at,
    pay,
  };

  return (
    <>
      <AppHeader />
      <main className="container app-main">
        <OnboardingFlow initial={initial} maxNiches={maxNiches} openLocations={openLocations} isOwner={admin} niches={nicheOptions} />
      </main>
    </>
  );
}
