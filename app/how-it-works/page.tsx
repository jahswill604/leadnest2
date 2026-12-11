import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import LeadRules from "@/components/LeadRules";
import CtaBand from "@/components/CtaBand";
import { STEPS } from "@/lib/site";

export const metadata = {
  title: "How it works",
  description: "How LeadNest finds, checks and delivers fresh Port Harcourt leads.",
};

export default function HowItWorksPage() {
  return (
    <SiteShell>
      <PageHero
        title="How LeadNest works"
        text="From your first sign-up to your first alert, in three steps."
      />
      <section className="container section-tight">
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li className="step" key={s.title}>
              <span className="step-n">{i + 1}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="container section">
        <div className="section-head">
          <h2>What counts as a lead</h2>
          <p>We would rather show you five good leads than fifty weak ones.</p>
        </div>
        <LeadRules />
      </section>
      <CtaBand />
    </SiteShell>
  );
}
