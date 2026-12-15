import Link from "next/link";
import AuthCta from "@/components/AuthCta";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import { SITE } from "@/lib/site";
import { BUSINESS_DAYS, BUSINESS_PRICE_NAIRA, PRO_DAYS, PRO_PRICE_NAIRA, TRIAL_DAYS } from "@/lib/plans";
import { BUSINESS_OPEN, PLAN_POINTS } from "@/lib/plan-copy";
import "./pricing-110c.css";

export const metadata = {
  title: "Pricing",
  description: "Free, Pro and Business plans. Every new account can start a 14-day Pro trial, no card needed.",
};

// Feature 107: the Pro card has a Pay button. It opens the Plan card in Settings, where the Paystack payment starts
// (a signed-out person is sent to sign in first). The prices come from lib/plans.ts so they are never typed twice.
// Feature 108b: the 14-day trial text.
// Feature 110c: three cards (Free, Pro, Business). Business says "Opens soon" until feature 110d turns payments on (BUSINESS_OPEN).
export default function PricingPage() {
  return (
    <SiteShell>
      <PageHero
        title="Pick the plan that fits"
        text={`Every new account can start a ${TRIAL_DAYS}-day Pro trial. No card needed. Pay only when you want to keep Pro, or move to Business for any number of niches.`}
      />
      <section className="container section-tight">
        <div className="plans plans-3">
          <div className="plan">
            <h3>Free</h3>
            <p className="price">Free</p>
            <ul className="plain-list">
              {PLAN_POINTS.free(SITE.city).map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <AuthCta />
          </div>
          <div className="plan plan-featured">
            <h3>Pro</h3>
            <p className="price">
              ₦{PRO_PRICE_NAIRA.toLocaleString("en-NG")} for {PRO_DAYS} days
            </p>
            <p className="muted" style={{ margin: "0 0 12px" }}>
              {TRIAL_DAYS}-day free trial for every new account. No card needed.
            </p>
            <ul className="plain-list">
              {PLAN_POINTS.pro.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <Link className="btn btn-lg" href="/dashboard/settings#plan">
              Pay for Pro
            </Link>
          </div>
          <div className="plan">
            <h3>Business</h3>
            <p className="price">
              ₦{BUSINESS_PRICE_NAIRA.toLocaleString("en-NG")} for {BUSINESS_DAYS} days
            </p>
            <p className="muted" style={{ margin: "0 0 12px" }}>
              For people who sell in many niches.
            </p>
            <ul className="plain-list">
              {PLAN_POINTS.business.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            {BUSINESS_OPEN ? (
              <Link className="btn btn-lg" href="/dashboard/settings#plan">
                Pay for Business
              </Link>
            ) : (
              <button type="button" className="btn btn-outline btn-lg" disabled>
                Opens soon
              </button>
            )}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
