import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@clerk/nextjs/server";
import AppHeader from "@/components/AppHeader";
import { createServerSupabase } from "@/lib/supabase/server";
import { needsOnboarding } from "@/lib/onboarding-gate";

// Shared shell for every /dashboard page: header, phone tab bar and the onboarding gate.
// Feature 109d (Handoff 108, chunk 4): the gate is BLOCKING for every account, new or old. Nothing under /dashboard opens until the person
// has finished the 4 onboarding steps (onboarding_step = 5) AND chosen a plan (plan_chosen_at, set only by the server: the free trial or Pro).
// It no longer looks at onboarding_completed, so people who finished the old onboarding go through the new steps once, and a person with no plan
// choice goes straight to the plan step. The read is filtered to the signed-in user's own row (row level security also limits it).
// If the read itself fails, the page still shows (fails open, as before). This is a screen gate, not a database lock.
// Homepage lead click: if a visitor clicked a lead on the homepage before logging in, the cookie `ln_next` holds that lead's id.
// Once they are through onboarding, /open/<id> sends them to that exact lead and clears the cookie.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("profiles")
    .select("onboarding_step, plan_chosen_at")
    .eq("user_id", userId ?? "")
    .maybeSingle();
  if (!error && needsOnboarding(data)) {
    redirect("/onboarding");
  }

  const waiting = (await cookies()).get("ln_next")?.value;
  if (waiting && /^[A-Za-z0-9_-]{1,64}$/.test(waiting)) {
    redirect(`/open/${waiting}`);
  }

  return (
    <>
      <AppHeader />
      <main className="container app-main">{children}</main>
    </>
  );
}
