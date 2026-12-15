import { auth } from "@clerk/nextjs/server";
import AppHeader from "@/components/AppHeader";
import OnboardingWizard, { type OnboardingInitial } from "@/components/OnboardingWizard";
import { createServerSupabase } from "@/lib/supabase/server";
import { NICHES, AREAS } from "@/lib/site";
import { nicheLimitFor } from "@/lib/plan";

export const metadata = { title: "Set up your leads" };
export const dynamic = "force-dynamic";

// New people start with an empty form. People who finished before arrive here from Settings, so their saved answers fill the form.
// Feature 099: Free accounts pick ONE niche (the page tells the wizard the limit; the server action enforces it again).
export default async function OnboardingPage() {
  const { userId } = await auth();
  const limit = nicheLimitFor(userId);
  const maxNiches = Number.isFinite(limit) ? limit : null; // null = no limit (admin)

  const supabase = await createServerSupabase();
  const { data: p, error } = await supabase
    .from("profiles")
    .select("niches, neighborhoods, temperature, onboarding_completed")
    .maybeSingle();
  if (error) console.error("onboarding profile read failed", error);

  const editing = !!p?.onboarding_completed;
  const known = NICHES.map((n) => n.name);
  const initial: OnboardingInitial | null = editing
    ? {
        niches: ((p?.niches ?? []) as string[]).filter((n) => known.includes(n)).slice(0, limit),
        areas: ((p?.neighborhoods ?? []) as string[]).filter((a) => AREAS.includes(a)),
        temperature: p?.temperature === "hot" ? "hot" : "hot_warm",
      }
    : null;

  return (
    <>
      <AppHeader />
      <main className="container app-main">
        <OnboardingWizard initial={initial} editing={editing} maxNiches={maxNiches} />
      </main>
    </>
  );
}
