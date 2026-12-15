import { auth } from "@clerk/nextjs/server";
import AppHeader from "@/components/AppHeader";
import OnboardingWizard, { type OnboardingInitial } from "@/components/OnboardingWizard";
import OnboardingFlow, { type FlowInitial, type PayState } from "@/components/OnboardingFlow";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminId } from "@/lib/admin";
import { NICHES, AREAS } from "@/lib/site";
import { effectivePlan, nicheLimit, type Plan } from "@/lib/plans";
import { needsOnboarding } from "@/lib/onboarding-gate";

export const metadata = { title: "Set up your leads" };
export const dynamic = "force-dynamic";

// Feature 109b (Handoff 108, chunk 2): two screens live here.
//  * Onboarding NOT finished (step below 5, no plan chosen, or no profile): the new 4 step flow (components/OnboardingFlow.tsx).
//    This includes people who finished the old onboarding before: they go through the new steps once, with their niches pre-selected.
//  * Onboarding finished (step 5 AND a chosen plan): the old wizard, used to edit answers from Settings (chunk 5 replaces it with a niche editor).
// Feature 109d fix (Handoff 113): this page uses the SAME rule as the dashboard gate (needsOnboarding), so the two can never disagree and loop.
// A profile at step 5 with no chosen plan (the database refuses this, so it is only a safety guard) opens the new flow at the plan step.
// If the profile can not be read, nothing is guessed: the person is told to refresh (no one skips the steps by a failed read).
// Feature 109c: Paystack sends the person back here with ?pay=done after paying (or ?pay=unavailable / ?pay=error if the payment could not start).
// The query only changes what the screen SAYS: the plan itself is only ever set by the Paystack webhook, which the page reads from the database.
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

  // Feature 099: the owner account is always Pro, with no limit.
  const admin = isAdminId(userId);
  const noEnd = admin || (p?.plan === "pro" && !p?.plan_expires_at);
  const known = NICHES.map((n) => n.name);
  const savedNiches = ((p?.niches ?? []) as string[]).filter((n) => known.includes(n));

  if (p && !needsOnboarding(p)) {
    const plan: Plan = admin || effectivePlan(p.plan, p.plan_expires_at) === "pro" ? "pro" : "free";
    const maxNiches = Math.min(nicheLimit(plan, noEnd), 99);
    const initial: OnboardingInitial = {
      niches: savedNiches,
      areas: ((p.neighborhoods ?? []) as string[]).filter((a) => AREAS.includes(a)),
      temperature: p.temperature === "hot" ? "hot" : "hot_warm",
    };
    return (
      <>
        <AppHeader />
        <main className="container app-main">
          <OnboardingWizard initial={initial} editing plan={plan} maxNiches={maxNiches} />
        </main>
      </>
    );
  }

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
        <OnboardingFlow initial={initial} maxNiches={maxNiches} />
      </main>
    </>
  );
}
