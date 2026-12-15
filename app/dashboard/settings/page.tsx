import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminId } from "@/lib/admin";
import { startProPayment } from "./pay-actions";
import { paystackConfigured, paystackTestMode } from "@/lib/paystack";
import { effectivePlan, PRO_DAYS, PRO_PRICE_NAIRA } from "@/lib/plans";
import DeleteAccount from "@/components/DeleteAccount";
import "@/components/settings-101.css";
import { SITE } from "@/lib/site";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const STRENGTH: Record<string, string> = {
  hot_warm: "Hot and warm leads",
  hot: "Hot leads only",
};

// Summary of the saved answers. "Edit preferences" opens the same three questions as onboarding, already filled in.
// Feature 099: Plan card. Free shows what is included and a "Notify me" button for Pro (no payment yet). Owner account shows Pro.
// Feature 101: new order (Handoff 97 section 6): Account, Lead preferences, Plan, Support and legal, Sign out, Delete account last.
// Delete account is hidden for the owner account (the server also refuses it).
// Feature 105: Pro can be paid for with Paystack (30 days). Only the webhook switches the plan, never this page.
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ pay?: string }> }) {
  const { pay } = await searchParams;
  const { userId } = await auth();
  const supabase = await createServerSupabase();
  const { data: p } = await supabase
    .from("profiles")
    .select("niches,neighborhoods,temperature,window_days,plan,plan_expires_at")
    .maybeSingle();

  let email = "";
  try {
    email = (await currentUser())?.primaryEmailAddress?.emailAddress ?? "";
  } catch {}

  const admin = isAdminId(userId);
  const isPro = admin || effectivePlan(p?.plan, p?.plan_expires_at) === "pro";
  const proUntil = !admin && isPro && p?.plan_expires_at ? new Date(p.plan_expires_at) : null;
  const proUntilText = proUntil
    ? proUntil.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" })
    : null;
  const canPay = !admin && !!p && paystackConfigured();
  const testMode = paystackTestMode();

  const planLabel = admin ? "Pro (owner)" : isPro ? (proUntilText ? `Pro until ${proUntilText}` : "Pro") : "Free (1 niche)";

  const rows: [string, string][] = p
    ? [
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
        <h2 style={{ fontSize: "1.2rem", marginBottom: 14 }}>Account</h2>
        {email ? (
          <p style={{ margin: "0 0 14px" }}>
            <strong>Signed in as</strong>
            <br />
            <span style={{ overflowWrap: "anywhere" }}>{email}</span>
          </p>
        ) : null}
        <p style={{ margin: "0 0 14px" }}>
          <strong>Plan</strong>
          <br />
          {planLabel}
        </p>
        <p className="muted" style={{ margin: 0 }}>
          Use the profile button at the top of the page to change your name, email or password.
        </p>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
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

      <div className="panel" id="plan" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: 14 }}>Your plan</h2>
        {pay === "done" ? (
          <p className="muted" style={{ margin: "0 0 16px" }}>
            Thank you. We are confirming your payment with Paystack. Pro switches on in a few seconds. Refresh this page if it still says Free.
          </p>
        ) : null}
        {pay === "error" || pay === "unavailable" ? (
          <p style={{ margin: "0 0 16px" }}>
            {pay === "unavailable" ? "Payments are not open yet." : "We could not start the payment. Please try again."}
          </p>
        ) : null}
        {isPro ? (
          <>
            <p style={{ margin: "0 0 16px" }}>
              <strong>{admin ? "Pro (owner account)" : proUntilText ? `Pro until ${proUntilText}` : "Pro"}</strong>
              <br />
              You can follow more than one niche.
            </p>
            {canPay && proUntil ? (
              <form action={startProPayment}>
                <button type="submit" className="btn btn-lg">Add {PRO_DAYS} more days (₦{PRO_PRICE_NAIRA.toLocaleString("en-NG")})</button>
              </form>
            ) : null}
          </>
        ) : (
          <>
            <p style={{ margin: "0 0 6px" }}><strong>Free</strong></p>
            <ul className="plain-list" style={{ margin: "0 0 16px" }}>
              <li>1 niche of your choice, and your areas</li>
              <li>Daily fresh leads for {SITE.city}</li>
              <li>Save leads and track each one</li>
            </ul>
            <p style={{ margin: "0 0 6px" }}><strong>Pro: ₦{PRO_PRICE_NAIRA.toLocaleString("en-NG")} for {PRO_DAYS} days</strong></p>
            <ul className="plain-list" style={{ margin: "0 0 16px" }}>
              <li>More than one niche</li>
            </ul>
            {canPay ? (
              <>
                {testMode ? (
                  <p className="muted" style={{ margin: "0 0 12px" }}>Test mode: no real money is taken.</p>
                ) : null}
                <form action={startProPayment}>
                  <button type="submit" className="btn btn-lg">Pay for Pro</button>
                </form>
              </>
            ) : (
              <p className="muted" style={{ margin: 0 }}>Payments are not open yet.</p>
            )}
          </>
        )}
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: 6 }}>Support and legal</h2>
        <nav className="settings-links" aria-label="Support and legal">
          <Link href="/faq">Help and questions</Link>
          <Link href="/contact">Contact us</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
        <SignOutButton redirectUrl="/">
          <button type="button" className="btn btn-outline btn-lg">Sign out</button>
        </SignOutButton>
      </div>

      {admin ? null : <DeleteAccount />}
    </>
  );
}
