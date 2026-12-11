import Link from "next/link";
import SiteShell from "@/components/SiteShell";
import { SITE } from "@/lib/site";

const steps = [
  {
    n: "1",
    title: "Tell us your niche",
    text: "Pick what you sell or offer and the areas you cover. It takes about a minute.",
  },
  {
    n: "2",
    title: "We check public listings daily",
    text: "Every 24 hours LeadNest scans public posts and keeps only fresh, reachable leads.",
  },
  {
    n: "3",
    title: "Get alerted and follow up",
    text: "When a lead matches your niche you are notified, with the contact from the post.",
  },
];

const niches = [
  "Real estate",
  "Cars",
  "Phones and electronics",
  "Fashion",
  "Home services",
  "Events",
  "Jobs and hiring",
  "Business services",
  "Food and catering",
  "And more",
];

const why = [
  {
    title: "Fresh only",
    text: "Leads older than 14 days are hidden, so you never chase cold posts.",
  },
  {
    title: "Contact included",
    text: "Every lead must show a contact written in the post. We never guess or invent one.",
  },
  {
    title: "Scored for you",
    text: "Each lead is labelled HOT, WARM or COLD so you know who to call first.",
  },
];

const faqs = [
  {
    q: "Where do the leads come from?",
    a: "From public posts. We start with Market Square Africa and will add more public sources over time.",
  },
  {
    q: "How fresh are the leads?",
    a: "Only leads posted in the last 14 days are shown. The list refreshes every 24 hours.",
  },
  {
    q: "Which cities do you cover?",
    a: "Port Harcourt for now. More cities will follow.",
  },
  {
    q: "Do you contact people for me?",
    a: "No. We show you the lead and the contact from the post. You decide whether and how to reach out.",
  },
  {
    q: "How is my data handled?",
    a: "We keep only what we need and show lead contacts to signed-in users only. Read our Privacy page for details.",
  },
];

export default function Home() {
  return (
    <SiteShell>
      <section className="container hero">
        <h1>Fresh {SITE.city} leads, sent to you when they match your niche</h1>
        <p className="muted lead-text">
          {SITE.name} finds people who recently posted that they want to buy, rent or hire, and
          alerts you while the lead is still fresh.
        </p>
        <div className="btn-row">
          <Link className="btn" href="/sign-up">
            Get started
          </Link>
          <Link className="btn btn-outline" href="/sign-in">
            Log in
          </Link>
        </div>
      </section>

      <section id="how" className="container section">
        <h2>How it works</h2>
        <div className="grid">
          {steps.map((s) => (
            <div className="card" key={s.n}>
              <div className="step-num">{s.n}</div>
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="niches" className="container section">
        <h2>Every niche, one city</h2>
        <p className="muted" style={{ margin: "8px 0 16px" }}>
          Choose the niches that matter to your business. You only see leads that match.
        </p>
        <div className="chips">
          {niches.map((n) => (
            <span className="chip" key={n}>
              {n}
            </span>
          ))}
        </div>
      </section>

      <section className="container section">
        <h2>Why {SITE.name}</h2>
        <div className="grid">
          {why.map((w) => (
            <div className="card" key={w.title}>
              <h3>{w.title}</h3>
              <p className="muted">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="container section">
        <h2>Pricing</h2>
        <p className="muted" style={{ margin: "8px 0 16px" }}>
          Free while we are in beta. Paid plans arrive later.
        </p>
        <div className="grid">
          <div className="card">
            <h3>Starter</h3>
            <p className="price">Free</p>
            <ul className="plain-list">
              <li>Daily fresh leads for {SITE.city}</li>
              <li>Choose your niches</li>
              <li>Lead dashboard and saved leads</li>
            </ul>
            <Link className="btn" href="/sign-up">
              Get started
            </Link>
          </div>
          <div className="card">
            <h3>Pro</h3>
            <p className="price">Coming soon</p>
            <ul className="plain-list">
              <li>More cities and sources</li>
              <li>More alert channels</li>
              <li>Connect your own social pages</li>
            </ul>
            <span className="btn btn-outline" aria-disabled="true">
              Coming soon
            </span>
          </div>
        </div>
      </section>

      <section id="faq" className="container section">
        <h2>Questions</h2>
        <div className="faq">
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p className="muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="contact" className="container section">
        <div className="card">
          <h2>Contact</h2>
          {SITE.contactEmail ? (
            <p style={{ marginTop: 8 }}>
              Email us at <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
            </p>
          ) : (
            <p className="muted" style={{ marginTop: 8 }}>
              Contact details are coming soon.
            </p>
          )}
          <p className="muted" style={{ marginTop: 8 }}>
            Want your data removed? Contact us and we will delete it.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
