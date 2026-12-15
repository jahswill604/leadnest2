import Link from "next/link";
import AuthCta from "@/components/AuthCta";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import { SITE } from "@/lib/site";
import { PRO_DAYS, PRO_PRICE_NAIRA } from "@/lib/plans";

export const metadata = {
  title: "Pricing",
  description: "LeadNest is free while in beta. Pro is available now if you want more than one niche.",
};

// Feature 107: the Pro card now has a Pay button. It opens the Plan card in Settings, where the Paystack payment starts
// (a signed-out person is sent to sign in first). The price comes from lib/plans.ts so it is never typed twice.
export default function PricingPage() {
  return (
    <SiteShell>
      <PageHero
        title="Free while we are in beta"
        text="Start free. Want more than one niche? You can get Pro now."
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
            <ul className="plain-list">
              <li>More than one niche</li>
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
