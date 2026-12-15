import Link from "next/link";
import SiteShell from "@/components/SiteShell";
import Engine from "@/components/Engine";
import Icon, { type IconName } from "@/components/Icon";
import AuthCta from "@/components/AuthCta";
import LeadRules from "@/components/LeadRules";
import CtaBand from "@/components/CtaBand";
import { STEPS, NICHES, SCORE_PARTS, TEMPS, AREAS } from "@/lib/site";

const METRICS: { icon: IconName; value: string; label: string }[] = [
  { icon: "pin", value: "Port Harcourt", label: "One city, done properly" },
  { icon: "clock", value: "Last 28 days", label: "Older posts are hidden" },
  { icon: "zap", value: "Every 24 hours", label: "A fresh scan, daily" },
  { icon: "phone", value: "Contact in the post", label: "No contact, no lead" },
];

const STEP_ICONS: IconName[] = ["user", "search", "inbox"];

export default function Home() {
  return (
    <SiteShell>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-pill">
              <span className="pulse-dot" aria-hidden="true" />
              Port Harcourt leads, free while in beta
            </span>
            <h1>Reach Port Harcourt buyers while they are still asking</h1>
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
      </section>

      <section className="container section">
        <div className="section-head center">
          <h2>Built for every kind of seller</h2>
          <p>Pick one niche or several. You only see requests that match.</p>
        </div>
        <div className="niche-grid niche-grid--home">
          {NICHES.map((n) => (
            <div className="niche" key={n.name}>
              <span className="niche-ico"><Icon name={n.icon} size={22} /></span>
              <div>
                <h3>{n.name}</h3>
                <p>{n.text}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="center-row">
          <Link className="text-link" href="/niches">
            See all niches <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>

      <section className="container section">
        <div className="score-grid">
          <div className="score-copy">
            <h2>Know which lead to call first</h2>
            <p>
              Every request is scored from 0 to 100, so the best ones rise to the top. No guessing,
              and no scrolling through weak posts.
            </p>
            <ul className="temps">
              {TEMPS.map((t) => (
                <li key={t.name}>
                  <span className={`badge badge-${t.tone}`}>{t.name} {t.range}</span>
                  <span className="t-text">{t.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="score-card">
            <div className="score-card-head">
              <strong>How the score is built</strong>
              <span>Out of 100</span>
            </div>
            <ul className="score-rows">
              {SCORE_PARTS.map((p) => (
                <li key={p.label}>
                  <div className="score-row-top">
                    <span>{p.label}</span>
                    <b>+{p.pts}</b>
                  </div>
                  <div className="track" aria-hidden="true">
                    <div className="fill" style={{ width: `${(p.pts / 30) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="score-total">
              <span>Total</span>
              <span>100</span>
            </div>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head center">
          <h2>Only leads you can act on</h2>
          <p>A lead is only useful if you can reach the person today. So the rules are strict.</p>
        </div>
        <LeadRules />
      </section>

      <section className="container section">
        <div className="section-head center">
          <h2>Where the leads come from</h2>
          <p>Public requests only. We never log in to private groups and we never guess a contact.</p>
        </div>
        <div className="source-grid">
          <div className="source">
            <span className="status status--live"><span className="dot" aria-hidden="true" /> Live now</span>
            <h3>Market Square Africa</h3>
            <p>Public requests posted by people in Port Harcourt, scanned every 24 hours.</p>
          </div>
          <div className="source">
            <span className="status status--soon"><span className="dot" aria-hidden="true" /> Coming next</span>
            <h3>Your own social pages</h3>
            <p>Connect your own pages in one tap so the comments, messages and mentions you receive become leads too.</p>
          </div>
        </div>
        <div style={{ marginTop: 28 }}>
          <p className="muted" style={{ marginBottom: 12, fontWeight: 600 }}>Target the neighborhoods you serve</p>
          <div className="chips">
            {AREAS.map((a) => (
              <span className="chip" key={a}><Icon name="pin" size={14} /> {a}</span>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </SiteShell>
  );
}
