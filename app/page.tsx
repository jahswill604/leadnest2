import Link from "next/link";
import SiteShell from "@/components/SiteShell";
import Icon from "@/components/Icon";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { readCatalog } from "@/lib/niche-catalog";
import { SITE, NICHES } from "@/lib/site";
import { ago, effective, norm, sourceLabel, type Temp } from "@/lib/lead-view";
import "@/components/lead-feed.css";
import "@/components/feed-v2.css";
import "@/components/lead-card.css";
import "@/components/lead-detail-103.css";
import "@/components/polish-097.css";
import "@/components/dash-098.css";
import "./home-101.css";

// Home page = a public preview of the dashboard: just the list of leads.
// Visitors who are not logged in see a few leads with NO contact details. Opening a lead or wanting more sends them to log in.
// Each lead links to /open/<id>: it remembers that exact lead, sends the visitor to log in, and after login (or sign-up and onboarding)
// opens that same lead. The full dashboard (/dashboard) stays behind login (see middleware.ts).
//
// IMPORTANT: this page reads with the admin key (no row level security), so it MUST apply the same rules the database applies to a
// logged-in person (policy leads_read_fresh): intent_status = 'clear', posted in the last 28 days, stored temperature hot/warm, or cold with
// score 50+. Otherwise a lead shows here but opens as "no longer available" after login. It also keeps only niches the owner has listed.

export const metadata = { title: "Leads in Port Harcourt" };
export const revalidate = 60;

const PREVIEW_COUNT = 5; // how many leads a logged-out visitor sees
const MIN_COLD_SCORE = 50; // same quality rule as the dashboard

type Row = {
  id: string;
  source: string;
  post_text: string;
  niche: string | null;
  area: string | null;
  budget: string | null;
  urgency: string | null;
  posted_at: string;
  score: number;
  temperature: Temp;
};

// Posts often have the phone number, email or @handle written inside them. Hide those on the public page.
function mask(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "•••••")
    .replace(/(^|\s)@[A-Za-z0-9_.]{2,}/g, "$1•••••")
    .replace(/\+?\d[\d\s\-().]{6,}\d/g, "•••••");
}

async function loadPreview(): Promise<{ leads: Row[]; total: number }> {
  try {
    const supabase = createAdminSupabase();
    const since = new Date(Date.now() - 28 * 86400000).toISOString();
    const catalog = await readCatalog();
    const listed = catalog && catalog.length > 0 ? new Set(catalog.filter((r) => r.listed).map((r) => norm(r.name))) : null;

    const { data, error } = await supabase
      .from("leads")
      .select("id, source, post_text, niche, area, budget, urgency, posted_at, score, temperature")
      .eq("city", SITE.city)
      .eq("intent_status", "clear")
      .gte("posted_at", since)
      .order("posted_at", { ascending: false })
      .limit(300);
    if (error || !data) return { leads: [], total: 0 };

    const good = (data as unknown as Row[])
      // The database rule, using the STORED temperature (the same test the logged-in dashboard is held to).
      .filter((l) => l.temperature === "hot" || l.temperature === "warm" || (l.temperature === "cold" && l.score >= MIN_COLD_SCORE))
      .filter((l) => !!l.niche && (!listed || listed.has(norm(l.niche))))
      .map((l) => ({ ...l, temperature: effective(l) }))
      .filter((l) => l.temperature !== "cold" || l.score >= MIN_COLD_SCORE);
    return { leads: good.slice(0, PREVIEW_COUNT), total: good.length };
  } catch {
    return { leads: [], total: 0 };
  }
}

export default async function Home() {
  const { leads, total } = await loadPreview();
  const more = Math.max(total - leads.length, 0);

  return (
    <SiteShell>
      <div className="container fv" style={{ paddingTop: 24, paddingBottom: 48 }}>
        <h1 style={{ fontSize: "1.6rem", marginBottom: 4 }}>Leads in {SITE.city}</h1>
        <p style={{ marginBottom: 20, opacity: 0.8 }}>
          Real requests from people who want to buy, rent or hire. Log in to open a lead and see the contact.
        </p>

        {leads.length === 0 ? (
          <div className="empty">
            <span className="how-ico"><Icon name="inbox" size={26} /></span>
            <h2 style={{ fontSize: "1.4rem" }}>New leads are on the way</h2>
            <p>We scan every day. Log in to set up your niches and get leads as soon as they appear.</p>
            <Link className="btn btn-lg" href="/sign-in">Log in</Link>
          </div>
        ) : (
          <>
            <div className="lf-list" style={{ display: "grid", gap: 14 }}>
              {leads.map((l) => {
                const icon = NICHES.find((n) => norm(n.name) === norm(l.niche ?? ""))?.icon ?? "inbox";
                const urgent = !!l.urgency && l.urgency !== "Not found";
                // Remembers this exact lead, asks the visitor to log in, then opens it.
                const open = `/open/${l.id}`;
                return (
                  <article key={l.id} className={`lc ${l.temperature}`}>
                    <header className="lc-head">
                      <span className="lc-mark" aria-hidden="true"><Icon name={icon} size={22} /></span>
                      <Link className="lc-meta lc-open" href={open}>
                        <strong>{l.niche ?? "Lead"}</strong>
                        <span>{ago(l.posted_at)} · {sourceLabel(l.source)}</span>
                      </Link>
                      <span className={`lf-badge ${l.temperature}`}>
                        {l.temperature === "hot" ? <Icon name="flame" size={14} /> : null}
                        {l.temperature}
                      </span>
                    </header>

                    <Link className="lc-open lc-textlink" href={open}>
                      <p className="lc-text">{mask(l.post_text)}</p>
                      <span className="lc-more">Log in to open <Icon name="arrow" size={14} /></span>
                    </Link>

                    {(l.area || (l.budget && l.budget !== "Not found") || urgent) && (
                      <ul className="lc-tags" aria-label="Lead details">
                        {l.area && <li><Icon name="pin" size={14} />{l.area}</li>}
                        {l.budget && l.budget !== "Not found" && <li>Budget: {l.budget}</li>}
                        {urgent && <li className="urgent"><Icon name="zap" size={14} />Urgent</li>}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="empty" style={{ marginTop: 24 }}>
              <h2 style={{ fontSize: "1.3rem" }}>
                {more > 0 ? `${more} more ${more === 1 ? "lead" : "leads"} inside` : "See every lead"}
              </h2>
              <p>Log in to see more leads, open any lead and get the contact.</p>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <Link className="btn btn-lg" href="/sign-in">Log in</Link>
                <Link className="btn btn-outline btn-lg" href="/sign-up">Create account</Link>
              </div>
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}
