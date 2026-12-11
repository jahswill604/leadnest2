import Link from "next/link";
import SiteShell from "@/components/SiteShell";
import LeadPreview from "@/components/LeadPreview";
import LeadRules from "@/components/LeadRules";
import CtaBand from "@/components/CtaBand";
import { STEPS } from "@/lib/site";

export default function Home() {
  return (
    <SiteShell>
      <section className="container hero">
        <div className="hero-grid">
          <div>
            <h1>Be the first to reply to new Port Harcourt buyers</h1>
            <p className="hero-text">
              LeadNest reads public requests every day, keeps the fresh ones that show a real contact,
              and alerts you when one fits your niche.
            </p>
            <div className="btn-row">
              <Link className="btn btn-lg" href="/sign-up">
                Create free account
              </Link>
              <Link className="btn btn-outline btn-lg" href="/how-it-works">
                See how it works
              </Link>
            </div>
            <p className="fine">Free while we are in beta. No card needed.</p>
          </div>
          <LeadPreview />
        </div>

        <div className="facts">
          <div className="fact">
            <strong>Port Harcourt</strong>
            <span>Local leads only, for now.</span>
          </div>
          <div className="fact">
            <strong>Last 14 days</strong>
            <span>Older posts are hidden.</span>
          </div>
          <div className="fact">
            <strong>Checked every day</strong>
            <span>New leads arrive every 24 hours.</span>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Three steps from sign-up to first lead</h2>
        </div>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li className="step" key={s.title}>
              <span className="step-n">{i + 1}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p style={{ marginTop: 20 }}>
          <Link className="text-link" href="/how-it-works">
            Read the full process
          </Link>
        </p>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Only leads you can act on</h2>
          <p>A lead is only useful if you can reach the person today. So we keep strict rules.</p>
        </div>
        <LeadRules />
      </section>

      <CtaBand />
    </SiteShell>
  );
}
