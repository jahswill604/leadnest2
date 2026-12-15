import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import PreferencesEditor from "@/components/PreferencesEditor";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminId } from "@/lib/admin";
import { NICHES, AREAS } from "@/lib/site";
import { preferenceNicheLimit } from "@/lib/niche-settings";
import { screenNicheLimit } from "@/lib/plans";

export const metadata = { title: "Edit preferences" };
export const dynamic = "force-dynamic";

// Feature 109e (Handoff 108, chunk 5): one page to change niches, neighborhoods and lead strength. It sits under /dashboard,
// so the onboarding gate already applies (nobody who has not finished onboarding gets here).
// Feature 110b: the niche limit comes from the plan (Free 1, Pro 3, Business and the owner any number, shown to the screen as 99).
export default async function PreferencesPage() {
  const { userId } = await auth();
  const supabase = await createServerSupabase();
  const { data: p, error } = await supabase
    .from("profiles")
    .select("niches, neighborhoods, temperature, plan, plan_expires_at")
    .eq("user_id", userId ?? "")
    .maybeSingle();

  if (error || !p) {
    return (
      <>
        <h1 className="app-title">Edit preferences</h1>
        <p className="app-sub">We could not load your preferences. Please refresh in a moment.</p>
        <p>
          <Link className="btn btn-outline btn-lg" href="/dashboard/settings">Back to Settings</Link>
        </p>
      </>
    );
  }

  const known = NICHES.map((n) => n.name);
  const maxNiches = screenNicheLimit(preferenceNicheLimit(p.plan, p.plan_expires_at, isAdminId(userId)));
  return (
    <PreferencesEditor
      maxNiches={maxNiches}
      initial={{
        niches: ((p.niches ?? []) as string[]).filter((n) => known.includes(n)).slice(0, maxNiches),
        areas: ((p.neighborhoods ?? []) as string[]).filter((a) => AREAS.includes(a)),
        temperature: p.temperature === "hot" ? "hot" : "hot_warm",
      }}
    />
  );
}
