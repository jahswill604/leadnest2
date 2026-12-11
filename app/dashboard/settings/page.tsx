import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Settings" };

const LEAD_TYPE: Record<string, string> = {
  looking: "People looking for something",
  agent: "Agents and sellers",
  both: "Both",
};
const STRENGTH: Record<string, string> = {
  hot_warm: "Hot and warm (score 50 to 100)",
  hot: "Hot only (score 80 to 100)",
};

// Read-only summary of the saved onboarding answers, with a button to change them.
// Editing in place (without repeating onboarding) is chunk 22.
export default async function SettingsPage() {
  const supabase = await createServerSupabase();
  const { data: p } = await supabase
    .from("profiles")
    .select("niches,neighborhoods,lead_type,temperature,window_days")
    .maybeSingle();
  const { data: email } = await supabase
    .from("alert_preferences")
    .select("enabled")
    .eq("channel", "email")
    .maybeSingle();

  const rows: [string, string][] = p
    ? [
        ["Niches", p.niches?.length ? p.niches.join(", ") : "None chosen"],
        ["Leads you want", LEAD_TYPE[p.lead_type] ?? p.lead_type],
        ["City", "Port Harcourt"],
        ["Neighborhoods", p.neighborhoods?.length ? p.neighborhoods.join(", ") : "All of Port Harcourt"],
        ["Lead strength", STRENGTH[p.temperature] ?? p.temperature],
        ["Freshness", `Last ${p.window_days} days`],
        ["Alerts", email?.enabled ? "In the app and by email" : "In the app only"],
      ]
    : [];

  return (
    <>
      <h1 className="app-title">Settings</h1>
      <p className="app-sub">The answers you gave when you set up LeadNest.</p>
      <div className="panel">
        {rows.length === 0 ? (
          <p>We could not load your answers. Try again in a moment.</p>
        ) : (
          rows.map(([label, value]) => (
            <p key={label} style={{ margin: "0 0 14px" }}>
              <strong>{label}</strong>
              <br />
              {value}
            </p>
          ))
        )}
        <Link className="btn btn-lg" href="/onboarding">Change your answers</Link>
      </div>
    </>
  );
}
