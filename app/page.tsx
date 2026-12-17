import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Show } from "@clerk/nextjs";
import SiteShell from "@/components/SiteShell";
import Engine from "@/components/Engine";
import Icon, { type IconName } from "@/components/Icon";
import PublicPreview, { PreviewLoading } from "@/components/PublicPreview";
import CtaBand from "@/components/CtaBand";
import { STEPS, SITE, SCORE_PARTS, TEMPS } from "@/lib/site";
import "./home-101.css";

// Home page: hero, what LeadNest is, up to three real lead previews (feature 136), how it works, scoring and freshness,
// privacy and sources, questions, closing call to action.
// Payments are switched off for now: the plans section is removed. Add it back here when payments return.

// Previews are read on each visit (from a 5 minute cache), never baked in at build time.
export const dynamic = "force-dynamic";

const TITLE = `LeadNest: recent buying requests in ${SITE.city}`;
const DESCRIPTION = `See real public requests from people in ${SITE.city} looking to buy, rent or hire, before you create an account.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: SITE.name, type: "website", url: "https://leadnest2-lk9j.vercel.app/" },
};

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
    a: "Yes. Open Settings and tap Edit preferences. You can switch it any time.",
  },
  {
    q: "Will every lead become a customer?",
    a: "No. LeadNest shows public requests. It does not promise a sale or that the person is still looking, so check the date and reply quickly.",
  },
  {
    q: "Do I need a card to start?",
    a: "No. LeadNest is free to use and there is nothing to pay.",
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
            <div className="btn-row">
              <a className="btn btn-lg" href="#opportunities">Explore Available Leads</a>
              <Show when="signed-out">
                <Link className="btn btn-ghost-light btn-lg" href="/sign-up">Create Free Account</Link>
              </Show>
              <Show when="signed-in">
                <Link className="btn btn-ghost-light btn-lg" href="/dashboard">Go to your dashboard</Link>
              </Show>
            </div>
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

      <section className="container section" id="opportunities" aria-labelledby="pv-title">
        <div className="section-head center">
          <h2 id="pv-title">See the opportunities LeadNest finds</h2>
          <p>
            Explore recent buying requests from people looking for products and services. See how LeadNest identifies
            opportunities before creating your free account.
          </p>
        </div>
        <Suspense fallback={<PreviewLoading />}>
          <PublicPreview />
        </Suspense>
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

      <section className="container section" aria-labelledby="home-score">
        <div className="score-grid">
          <div className="score-copy">
            <h2 id="home-score">Lead score and freshness</h2>
            <p>Each lead gets a score from 0 to 100 for intent and freshness. Its age decides how warm it can be.</p>
            <ul className="temps">
              {TEMPS.map((t) => (
                <li key={t.name}>
                  <strong>{t.name}</strong>
                  <span className="t-text">{t.range}. {t.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="score-card">
            <ul className="score-rows">
              {SCORE_PARTS.map((p) => (
                <li className="score-row-top" key={p.label}>
                  <span>{p.label}</span>
                  <b>{p.pts} points</b>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="container section" aria-labelledby="home-privacy">
        <div className="section-head center">
          <h2 id="home-privacy">Public sources, private details protected</h2>
          <p>
            LeadNest reads publicly available requests only, never private groups or pages. Previews leave out names,
            contacts, links and the original words. Full details are for signed-in members.
          </p>
        </div>
        <div className="home-more">
          <Link className="text-link" href="/privacy">
            Read the privacy page <Icon name="arrow" size={18} />
          </Link>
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
