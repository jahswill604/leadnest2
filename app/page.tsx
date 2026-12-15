import Link from "next/link";
import SiteShell from "@/components/SiteShell";
import Engine from "@/components/Engine";
import Icon, { type IconName } from "@/components/Icon";
import AuthCta from "@/components/AuthCta";
import CtaBand from "@/components/CtaBand";
import { STEPS, SITE } from "@/lib/site";
import "./home-101.css";

// Feature 102: Home page in the order from Handoff 97 section 7:
// hero, one example lead (clearly marked), how it works, plans (Free and Pro), questions, closing call to action.
// The niche list, score card, lead rules and sources sections moved off this page (links point to /niches and /how-it-works).
// Nothing here promises more than the product does. No price is shown: Pro says "Coming soon" until the owner decides.
// The example lead is invented on purpose and says so. It has no name, handle or phone number.

const METRICS: { icon: IconName; value: string; label: string }[] = [
  { icon: "pin", value: "Port Harcourt", label: "One city, done properly" },
  { icon: "clock", value: "Last 28 days", label: "Older posts are hidden" },
  { icon: "zap", value: "Every 24 hours", label: "A fresh scan, daily" },
  { icon: "phone", value: "Contact in the post", label: "No contact, no lead" },
];

const STEP_ICONS: IconName[] = ["user", "search", "inbox"];

const QUESTIONS: { q: string; a: string }[] = [
  {
    q: "Where do the leads come from?",
    a: "From public requests posted by people in Port Harcourt, scanned every 24 hours. We never log in to private groups and we never guess a contact. A lead is only shown when the contact is written in the post.",
  },
  {
    q: "Can I change my niche later?",
    a: "Yes. Open Settings and tap Edit preferences. The free plan follows 1 niche, and you can switch it any time.",
  },
  {
    q: "Do I need a card to start?",
    a: "No. LeadNest is free while in beta, and we will tell you well before any paid plan begins.",
  },
];

export default function Home() {
  return (
    <SiteShell>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-pill">
              <span className="pulse-dot" aria-hidden="true" />
              Leads for {SITE.city}
            </span>
            <h1>Find people who are ready to buy, right now</h1>
            <p className="hero-text">
              People post what they need to buy, rent or hire. LeadNest finds those requests every day,
              keeps the real ones with a contact, and shows you the ones that fit your business.
            </p>
            <AuthCta onNavy secondary={{ href: "/how-it-works", label: "See how it works" }} />
            <ul className="hero-checks">
              <li><Icon name="check" size={18} /> No card needed</li>
              <li><Icon name="check" size={18} /> Public posts only</li>
              <li><Icon name="check" size={18} /> Ready in about a minute</li>
            </ul>
          </div>
          <Engine />
        </div>
      </section>

      <section className="container metrics" aria-label="Key facts">
        <div className="metrics-grid">
          {METRICS.map((m) => (
            <div className="metric" key={m.value}>
              <span className="metric-ico"><Icon name={m.icon} size={22} /></span>
              <div>
                <strong>{m.value}</strong>
                <span>{m.label}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head center">
          <h2>What a lead looks like</h2>
          <p>Every lead is a real request with a way to reach the person.</p>
        </div>
        <div className="example-wrap">
          <article className="example-lead" aria-label="Example lead">
            <div className="example-top">
              <span className="example-tag">Example lead</span>
              <span className="example-time">Posted 2 days ago</span>
            </div>
            <p className="example-text">
              Looking for a 2 bedroom flat to rent in Woji. Budget is around ₦1.5m a year. I want to move this month. Call me.
            </p>
            <ul className="example-meta">
              <li>Woji</li>
              <li>Contact in the post</li>
            </ul>
          </article>
          <p className="example-note">
            This is an example. Real leads show the full post and the contact written in it.
          </p>
        </div>
      </section>

      <section className="container section">
        <div className="section-head center">
          <h2>From sign-up to first lead in three steps</h2>
          <p>No searching through posts all day. Tell us what you sell and we do the watching.</p>
        </div>
        <ol className="how-grid" style={{ listStyle: "none" }}>
          {STEPS.map((s, i) => (
            <li className="how-card" key={s.title}>
              <div className="how-top">
                <span className="how-ico"><Icon name={STEP_ICONS[i]} size={26} /></span>
                <span className="how-n" aria-hidden="true">{i + 1}</span>
              </div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="home-more">
          <Link className="text-link" href="/how-it-works">
            How leads are checked and scored <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>

      <section className="container section-tight" aria-labelledby="home-plans">
        <div className="section-head center">
          <h2 id="home-plans">Free while we are in beta</h2>
          <p>Start free. Paid plans come later, and we will tell you well before.</p>
        </div>
        <div className="plans">
          <div className="plan plan-featured">
            <h3>Free</h3>
            <p className="price">Free</p>
            <ul className="plain-list">
              <li>Daily fresh leads for {SITE.city}</li>
              <li>1 niche of your choice, and your areas</li>
              <li>Save leads and track each one</li>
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
            </ul>
            <Link className="btn btn-outline btn-lg" href="/dashboard/settings#plan">
              Notify me
            </Link>
          </div>
        </div>
      </section>

      <section className="container section" aria-labelledby="home-faq">
        <div className="section-head center">
          <h2 id="home-faq">Questions</h2>
        </div>
        <div className="faq home-faq">
          {QUESTIONS.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
        <div className="home-more">
          <Link className="text-link" href="/faq">
            More questions <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>

      <CtaBand />
    </SiteShell>
  );
}
