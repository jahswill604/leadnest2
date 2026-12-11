import SiteShell from "@/components/SiteShell";
import PageHero from "@/components/PageHero";
import CtaBand from "@/components/CtaBand";
import Icon from "@/components/Icon";
import { NICHES } from "@/lib/site";

export const metadata = {
  title: "Niches",
  description: "The kinds of requests LeadNest looks for in Port Harcourt.",
};

export default function NichesPage() {
  return (
    <SiteShell>
      <PageHero
        title="Every niche, one city"
        text="Choose the niches that fit your business. You only see leads that match."
      />
      <section className="container section-tight">
        <div className="niche-grid">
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
        <p className="muted" style={{ marginTop: 20, maxWidth: "62ch" }}>
          What you see on a given day depends on what people post on our public sources. Not every niche has a new lead every day.
        </p>
      </section>
      <CtaBand />
    </SiteShell>
  );
}
