import Link from "next/link";
import AuthCta from "@/components/AuthCta";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import { SITE } from "@/lib/site";
import { PRO_DAYS, PRO_PRICE_NAIRA, TRIAL_DAYS } from "@/lib/plans";

export const metadata = {
  title: "Pricing",
  description: "LeadNest is free while in beta. Every new account starts with a 14-day Pro trial, no card needed.",
};

// Feature 107: the Pro card has a Pay button. It opens the Plan card in Settings, where the Paystack payment starts
// (a signed-out person is sent to sign in first). The price comes from lib/plans.ts so it is never typed twice.
// Feature 108b: the 14-day trial text. The trial is built (database trigger, feature 108), so the words are true now.
export default function PricingPage() {
  return (
    <SiteShell>
      <PageHero
        title="Free while we are in beta"
        text={`Every new account starts with a ${TRIAL_DAYS}-day Pro trial. No card needed. You can also pay for Pro any time.`}
      />
      <section className="container section-tight">
        <div className="plans">
          <div className="plan plan-featured">
            <h3>Starter</h3>
            <p className="price">Free</p>
            <ul className="plain-list">
              <li>Daily fresh leads for {SITE.city}</li>
              <li>1 niche of your choice, and your areas</li>
              <li>Lead dashboard with search and filters</li>
              <li>Save leads and track each one</li>
              <li>Call, WhatsApp and profile links on every lead</li>
            </ul>
            <AuthCta />
          </div>
          <div className="plan">
            <h3>Pro</h3>
            <p className="price">
              ₦{PRO_PRICE_NAIRA.toLocaleString("en-NG")} for {PRO_DAYS} days
            </p>
            <p className="muted" style={{ margin: "0 0 12px" }}>
              {TRIAL_DAYS}-day free trial for every new account. No card needed.
            </p>
            <ul className="plain-list">
              <li>More than one niche (up to 3)</li>
              <li>More cities and sources (coming soon)</li>
              <li>Email, WhatsApp and Telegram alerts (coming soon)</li>
              <li>Connect your own social pages (coming soon)</li>
            </ul>
            <Link className="btn btn-lg" href="/dashboard/settings#plan">
              Pay for Pro
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
