import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import { createServerSupabase } from "@/lib/supabase/server";

// Shared shell for every /dashboard page: header, phone tab bar and the onboarding gate.
// Users who have not finished onboarding go to /onboarding. Row level security means the read only ever
// sees the signed-in user's own row. If the read itself fails, the page still shows (fails open).
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .maybeSingle();
  if (!error && !data?.onboarding_completed) {
    redirect("/onboarding");
  }

  return (
    <>
      <AppHeader />
      <main className="container app-main">{children}</main>
    </>
  );
}
