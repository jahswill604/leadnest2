import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import { SITE } from "@/lib/site";

export const metadata = {
  title: "Contact",
  description: "Get in touch with LeadNest or ask us to remove your data.",
};

export default function ContactPage() {
  return (
    <SiteShell>
      <PageHero title="Contact us" text="Questions, feedback, or a request to remove your data." />
      <section className="container section-tight">
        <div className="card">
          {SITE.contactEmail ? (
            <p>
              Email <a className="text-link" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a> and we will reply as soon as we can.
            </p>
          ) : (
            <p>Contact details are coming soon.</p>
          )}
          <p className="muted" style={{ marginTop: 12 }}>
            If you appear in a lead and want it removed, tell us and we will delete it.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
