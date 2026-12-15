import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { SITE } from "@/lib/site";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const STRENGTH: Record<string, string> = {
  hot_warm: "Hot and warm leads",
  hot: "Hot leads only",
};

// Summary of the saved answers. "Edit preferences" opens the same three questions as onboarding, already filled in.
export default async function SettingsPage() {
  const supabase = await createServerSupabase();
  const { data: p } = await supabase
    .from("profiles")
    .select("niches,neighborhoods,temperature,window_days,plan")
    .maybeSingle();

  let email = "";
  try {
    email = (await currentUser())?.primaryEmailAddress?.emailAddress ?? "";
  } catch {}

  const rows: [string, string][] = p
    ? [
        ["Plan", p.plan === "pro" ? "Pro" : "Free (1 niche)"],
        ["Niches", p.niches?.length ? p.niches.join(", ") : "None chosen"],
        ["City", SITE.city],
        ["Neighborhoods", p.neighborhoods?.length ? p.neighborhoods.join(", ") : `All of ${SITE.city}`],
        ["Lead strength", STRENGTH[p.temperature] ?? "Hot and warm leads"],
        ["Freshness", `Last ${p.window_days ?? 28} days`],
      ]
    : [];

  return (
    <>
      <h1 className="app-title">Settings</h1>
      <p className="app-sub">Your preferences decide which leads you see.</p>

      <div className="panel" style={{ marginTop: 20 }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: 14 }}>Lead preferences</h2>
        {rows.length === 0 ? (
          <p>We could not load your preferences. Please refresh in a moment.</p>
        ) : (
          rows.map(([label, value]) => (
            <p key={label} style={{ margin: "0 0 14px" }}>
              <strong>{label}</strong>
              <br />
              {value}
            </p>
          ))
        )}
        <p className="muted" style={{ margin: "0 0 18px" }}>
          Email, WhatsApp and Telegram alerts are coming soon. For now, new leads appear in your dashboard.
        </p>
        <Link className="btn btn-lg" href="/onboarding">Edit preferences</Link>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: 14 }}>Account</h2>
        {email ? (
          <p style={{ margin: "0 0 14px" }}>
            <strong>Signed in as</strong>
            <br />
            <span style={{ overflowWrap: "anywhere" }}>{email}</span>
          </p>
        ) : null}
        <p className="muted" style={{ margin: "0 0 18px" }}>
          Use the profile button at the top of the page to change your name, email or password.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <SignOutButton redirectUrl="/">
            <button type="button" className="btn btn-outline btn-lg">Sign out</button>
          </SignOutButton>
          <Link className="btn btn-outline btn-lg" href="/contact">Contact us</Link>
        </div>
      </div>
    </>
  );
}
