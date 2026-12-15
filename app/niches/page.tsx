import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import CtaBand from "@/components/CtaBand";
import Icon from "@/components/Icon";
import { getNicheOptions } from "@/lib/niche-catalog";

export const metadata = {
  title: "Niches",
  description: "The kinds of requests LeadNest looks for in Port Harcourt.",
};

// Feature 113: the public page shows only the niches the owner has listed.
export const dynamic = "force-dynamic";

export default async function NichesPage() {
  const niches = await getNicheOptions(false);
  return (
    <SiteShell>
      <PageHero
        title="Every niche, one city"
        text="Choose the niches that fit your business. You only see leads that match."
      />
      <section className="container section-tight">
        <div className="niche-grid">
          {niches.map((n) => (
            <div className="niche" key={n.name}>
              <span className="niche-ico"><Icon name={n.icon} size={22} /></span>
              <div>
                <h3>{n.name}</h3>
                <p>{n.text}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 20, maxWidth: "62ch" }}>
          What you see on a given day depends on what people post on our public sources. Not every niche has a new lead every day.
        </p>
      </section>
      <CtaBand />
    </SiteShell>
  );
}
