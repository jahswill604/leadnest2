import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminId } from "@/lib/admin";
import { startProPayment, startBusinessPayment } from "./pay-actions";
import { feedCity } from "@/lib/feed-scope";
import { paystackConfigured, paystackTestMode } from "@/lib/paystack";
import {
  effectivePlan,
  isTrialPlan,
  proEnded,
  BUSINESS_DAYS,
  BUSINESS_PRICE_NAIRA,
  PRO_DAYS,
  PRO_PRICE_NAIRA,
  TRIAL_DAYS,
} from "@/lib/plans";
import { BUSINESS_OPEN, PLAN_POINTS } from "@/lib/plan-copy";
import DeleteAccount from "@/components/DeleteAccount";
import "@/components/settings-101.css";
import { SITE } from "@/lib/site";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const STRENGTH: Record<string, string> = {
  hot_warm: "Hot and warm leads",
  hot: "Hot leads only",
};

// Summary of the saved answers. "Edit preferences" opens the preferences editor (feature 110b: straight there, no redirect through /onboarding).
// Feature 099: Plan card. Free shows what is included and a "Notify me" button for Pro (no payment yet). Owner account shows Pro.
// Feature 101: new order (Handoff 97 section 6): Account, Lead preferences, Plan, Support and legal, Sign out, Delete account last.
// Delete account is hidden for the owner account (the server also refuses it).
// Feature 105: Pro can be paid for with Paystack (30 days). Only the webhook switches the plan, never this page.
// Feature 108b: the Plan card says when the 14-day trial ends, and what to do once it has ended.
// A payment made during the trial adds the paid days AFTER the trial end (the webhook starts from the current end date).
// Feature 110b: the Plan card knows Business (any number of niches).
// Feature 110c: the Plan card also shows the Business plan to everyone who is not on it. Feature 113 (110d) turned its payment on (BUSINESS_OPEN).
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ pay?: string }> }) {
  const { pay } = await searchParams;
  const { userId } = await auth();
  const supabase = await createServerSupabase();
  const { data: p } = await supabase
    .from("profiles")
    .select("niches,neighborhoods,temperature,window_days,plan,plan_expires_at,trial_ends_at,city,business_city")
    .maybeSingle();

  const openRes = await supabase.from("open_locations").select("city");
  const city = feedCity(p?.business_city, p?.city, ((openRes.data ?? []) as { city: string }[]).map((r) => r.city));

  let email = "";
  try {
    email = (await currentUser())?.primaryEmailAddress?.emailAddress ?? "";
  } catch {}

  const admin = isAdminId(userId);
  const eff = effectivePlan(p?.plan, p?.plan_expires_at);
  const isBusiness = !admin && eff === "business";
  const isPro = admin || eff === "pro" || isBusiness;
  const proUntil = !admin && isPro && p?.plan_expires_at ? new Date(p.plan_expires_at) : null;
  const proUntilText = proUntil
    ? proUntil.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" })
    : null;
  const canPay = !admin && !!p && paystackConfigured();
  const testMode = paystackTestMode();

  // Trial: the plan end date is still the trial end date (nothing paid yet). Ended: Pro or Business ran out (trial or paid).
  const trialFlag = isTrialPlan(p?.trial_ends_at, p?.plan_expires_at);
  const onTrial = !admin && isPro && !isBusiness && trialFlag;
  const ended = !admin && !isPro && proEnded(p?.plan, p?.plan_expires_at);
  const endedTrial = ended && trialFlag;
  const endedName = p?.plan === "business" ? "Business" : "Pro";

  const planLabel = admin
    ? "Owner (everything unlocked)"
    : isBusiness
      ? proUntilText
        ? `Business until ${proUntilText}`
        : "Business"
      : isPro
        ? onTrial && proUntilText
          ? `Free trial until ${proUntilText}`
          : proUntilText
            ? `Pro until ${proUntilText}`
            : "Pro"
        : ended
          ? endedTrial
            ? "Trial ended"
            : `${endedName} ended`
          : "Free (1 niche)";

  const rows: [string, string][] = p
    ? [
        ["Niches", p.niches?.length ? p.niches.join(", ") : "None chosen"],
        ["City", city],
        ["Neighborhoods", p.neighborhoods?.length ? p.neighborhoods.join(", ") : `All of ${city}`],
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
        <Link className="btn btn-lg" href="/dashboard/settings/preferences">Edit preferences</Link>
      </div>

      <div className="panel" id="plan" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: 14 }}>Your plan</h2>
        {pay === "done" ? (
          <p className="muted" style={{ margin: "0 0 16px" }}>
            Thank you. We are confirming your payment with Paystack. Your plan switches on in a few seconds. Refresh this page if it has not changed.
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
              <strong>
                {admin
                  ? "Owner account (everything unlocked)"
                  : isBusiness
                    ? proUntilText
                      ? `Business until ${proUntilText}`
                      : "Business"
                    : onTrial && proUntilText
                      ? `Free trial until ${proUntilText}`
                      : proUntilText
                        ? `Pro until ${proUntilText}`
                        : "Pro"}
              </strong>
              <br />
              {onTrial
                ? `You have Pro for ${TRIAL_DAYS} days with up to 3 niches. No card needed.`
                : admin || isBusiness
                  ? "You can follow any number of niches."
                  : "You can follow more than one niche."}
            </p>
            {canPay && proUntil && !isBusiness ? (
              <>
                {testMode ? (
                  <p className="muted" style={{ margin: "0 0 12px" }}>Test mode: no real money is taken.</p>
                ) : null}
                {onTrial ? (
                  <p className="muted" style={{ margin: "0 0 12px" }}>
                    Pay now and your {PRO_DAYS} paid days start when the trial ends.
                  </p>
                ) : null}
                <form action={startProPayment}>
                  <button type="submit" className="btn btn-lg">
                    {onTrial
                      ? `Pay for Pro (₦${PRO_PRICE_NAIRA.toLocaleString("en-NG")})`
                      : `Add ${PRO_DAYS} more days (₦${PRO_PRICE_NAIRA.toLocaleString("en-NG")})`}
                  </button>
                </form>
              </>
            ) : null}
          </>
        ) : (
          <>
            {ended ? (
              <>
                <p style={{ margin: "0 0 6px" }}>
                  <strong>{endedTrial ? `Your ${TRIAL_DAYS}-day trial has ended` : `Your ${endedName} time has ended`}</strong>
                </p>
                <p style={{ margin: "0 0 16px" }}>Pay for Pro to get new leads again. Your saved leads stay open.</p>
              </>
            ) : (
              <>
                <p style={{ margin: "0 0 6px" }}><strong>Free</strong></p>
                <ul className="plain-list" style={{ margin: "0 0 16px" }}>
                  <li>1 niche of your choice, and your areas</li>
                  <li>Daily fresh leads for {SITE.city}</li>
                  <li>Save leads and track each one</li>
                </ul>
              </>
            )}
            <p style={{ margin: "0 0 6px" }}><strong>Pro: ₦{PRO_PRICE_NAIRA.toLocaleString("en-NG")} for {PRO_DAYS} days</strong></p>
            <ul className="plain-list" style={{ margin: "0 0 16px" }}>
              <li>More than one niche (up to 3)</li>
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

        {isBusiness && canPay && proUntil ? (
          <>
            {testMode ? <p className="muted" style={{ margin: "0 0 12px" }}>Test mode: no real money is taken.</p> : null}
            <form action={startBusinessPayment}>
              <button type="submit" className="btn btn-lg">
                {`Add ${BUSINESS_DAYS} more days (₦${BUSINESS_PRICE_NAIRA.toLocaleString("en-NG")})`}
              </button>
            </form>
          </>
        ) : null}

        {!admin && !isBusiness ? (
          <div style={{ marginTop: 22 }}>
            <p style={{ margin: "0 0 6px" }}>
              <strong>Business: ₦{BUSINESS_PRICE_NAIRA.toLocaleString("en-NG")} for {BUSINESS_DAYS} days</strong>
            </p>
            <ul className="plain-list" style={{ margin: "0 0 10px" }}>
              {PLAN_POINTS.business.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            {!BUSINESS_OPEN ? (
              <p className="muted" style={{ margin: 0 }}>Opens soon.</p>
            ) : canPay && !(isPro && !proUntil) ? (
              <>
                {testMode ? <p className="muted" style={{ margin: "0 0 12px" }}>Test mode: no real money is taken.</p> : null}
                <form action={startBusinessPayment}>
                  <button type="submit" className="btn btn-lg">Pay for Business</button>
                </form>
              </>
            ) : (
              <p className="muted" style={{ margin: 0 }}>Payments are not open yet.</p>
            )}
          </div>
        ) : null}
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
