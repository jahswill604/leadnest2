import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import { SITE } from "@/lib/site";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <SiteShell>
      <PageHero
        title={`About ${SITE.name}`}
        text="Good leads go cold fast. We help you reach them while they are still warm."
      />
      <section className="container section-tight">
        <div className="measure">
          <p>
            Someone posts that they need a flat, a car or a service. By the time you see it, three other sellers have already called.
          </p>
          <p style={{ marginTop: 14 }}>
            {SITE.name} watches public requests in {SITE.city} every day, keeps only fresh ones that show a real contact, and shows you the ones that match your niche.
          </p>
          <h2 style={{ fontSize: "1.5rem", margin: "32px 0 8px" }}>What we do not do</h2>
          <p>
            We read public posts only. We do not log in to private groups, and we never guess or invent contact details.
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
