import { auth } from "@clerk/nextjs/server";
import AppHeader from "@/components/AppHeader";
import OnboardingWizard, { type OnboardingInitial } from "@/components/OnboardingWizard";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminId } from "@/lib/admin";
import { NICHES, AREAS } from "@/lib/site";
import { effectivePlan, nicheLimit, type Plan } from "@/lib/plans";

export const metadata = { title: "Set up your leads" };
export const dynamic = "force-dynamic";

// New people start with an empty form. People who finished before arrive here from Settings, so their saved answers fill the form.
// Feature 108: a person with no profile yet is about to start the 14-day trial (Pro), so they can pick up to 3 niches.
export default async function OnboardingPage() {
  const { userId } = await auth();
  const supabase = await createServerSupabase();
  const { data: p, error } = await supabase
    .from("profiles")
    .select("niches, neighborhoods, temperature, onboarding_completed, plan, plan_expires_at")
    .maybeSingle();
  if (error) console.error("onboarding profile read failed", error);

  // Feature 099: the owner account is always Pro, with no limit.
  const admin = isAdminId(userId);
  const fresh = !p && !error;
  const plan: Plan = admin || fresh || effectivePlan(p?.plan, p?.plan_expires_at) === "pro" ? "pro" : "free";
  const noEnd = admin || (p?.plan === "pro" && !p?.plan_expires_at);
  const maxNiches = Math.min(nicheLimit(plan, noEnd), 99);
  const editing = !!p?.onboarding_completed;
  const known = NICHES.map((n) => n.name);
  const initial: OnboardingInitial | null = editing
    ? {
        niches: ((p?.niches ?? []) as string[]).filter((n) => known.includes(n)),
        areas: ((p?.neighborhoods ?? []) as string[]).filter((a) => AREAS.includes(a)),
        temperature: p?.temperature === "hot" ? "hot" : "hot_warm",
      }
    : null;

  return (
    <>
      <AppHeader />
      <main className="container app-main">
        <OnboardingWizard initial={initial} editing={editing} plan={plan} maxNiches={maxNiches} />
      </main>
    </>
  );
}
