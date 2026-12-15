import Link from "next/link";
import AuthCta from "@/components/AuthCta";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import { SITE } from "@/lib/site";

export const metadata = {
  title: "Pricing",
  description: "LeadNest is free while in beta. Paid plans come later.",
};

export default function PricingPage() {
  return (
    <SiteShell>
      <PageHero
        title="Free while we are in beta"
        text="Start free. We will tell you well before any paid plan begins."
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
            <p className="price">Coming soon</p>
            <ul className="plain-list">
              <li>More than one niche</li>
              <li>More cities and sources</li>
              <li>Email, WhatsApp and Telegram alerts</li>
              <li>Connect your own social pages</li>
            </ul>
            <Link className="btn btn-outline btn-lg" href="/dashboard/settings#plan">
              Notify me
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
