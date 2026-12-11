import Link from "next/link";
import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import { FAQS } from "@/lib/site";

export const metadata = {
  title: "FAQ",
  description: "Answers about where LeadNest leads come from and how they are checked.",
};

export default function FaqPage() {
  return (
    <SiteShell>
      <PageHero title="Questions and answers" />
      <section className="container section-tight">
        <div className="faq">
          {FAQS.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 24 }}>
          Still unsure? <Link className="text-link" href="/contact">Contact us</Link>.
        </p>
      </section>
    </SiteShell>
  );
}
