import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import Icon from "@/components/Icon";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/components/lead-feed.css";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

type Temp = "hot" | "warm" | "cold";

type Lead = {
  id: string;
  source: string;
  source_url: string;
  post_text: string;
  poster: string | null;
  contact: string;
  niche: string | null;
  area: string | null;
  budget: string | null;
  urgency: string | null;
  posted_at: string;
  score: number;
  temperature: Temp;
};

// "Real estate", "real-estate" and "Real_Estate" all become "realestate".
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const ageDays = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

// Owner rule (2026-12-11, feature 021): a cold lead is shown only if it is a quality lead (score 50 or more).
const MIN_COLD_SCORE = 50;

function ago(iso: string) {
  const days = ageDays(iso);
  if (days <= 0) return "Today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

// Owner rule (2026-12-11): up to 7 days hot, 8 to 14 days warm, 15 to 28 days cold (still shown if quality).
// The stored label is only a snapshot, so the label shown always follows the age.
function effective(l: Lead): Temp {
  const d = ageDays(l.posted_at);
  if (d > 14) return "cold";
  if (d > 7) return "warm";
  return l.temperature === "hot" ? "hot" : "warm";
}

// The contact field can hold a phone number and a profile link, joined by " | ".
function contactParts(contact: string) {
  return contact
    .split("|")
    .map((p) => p.trim())
    .filter((p) => p && p.toLowerCase() !== "not found");
}

function ContactButton({ part, first }: { part: string; first: boolean }) {
  const cls = first ? "lf-act primary" : "lf-act";
  if (/^https?:\/\//i.test(part)) {
    const label = part.includes("x.com/") ? "Open profile on X" : "Open profile";
    return <a className={cls} href={part} target="_blank" rel="noopener noreferrer nofollow">{label}</a>;
  }
  const digits = part.replace(/[^\d+]/g, "");
  return <a className={cls} href={`tel:${digits}`}>Call {part}</a>;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ temp?: string }>;
}) {
  const { temp } = await searchParams;
  const filter = temp === "hot" || temp === "warm" || temp === "cold" ? temp : "all";
  const { userId } = await auth();
  const supabase = await createServerSupabase();

  const { data: profile } = await supabase
    .from("profiles")
    .select("niches, neighborhoods, temperature, city")
    .eq("user_id", userId ?? "")
    .maybeSingle();

  const niches: string[] = profile?.niches ?? [];
  const hoods: string[] = profile?.neighborhoods ?? [];
  const hotOnly = profile?.temperature === "hot";
  // Feature 038: the database holds leads from every city. A user only sees their own city (Port Harcourt for now).
  const city: string = profile?.city || "Port Harcourt";

  // Row level security already hides anything 28 days old or older, and stored cold leads that score below 50.
  const { data, error } = await supabase
    .from("leads")
    .select("id, source, source_url, post_text, poster, contact, niche, area, budget, urgency, posted_at, score, temperature")
    .eq("city", city)
    .order("posted_at", { ascending: false })
    .limit(300);

  const wanted = new Set(niches.map(norm));
  const wantedHoods = hoods.map(norm);

  const leads = ((data ?? []) as Lead[])
    .map((l) => ({ ...l, temperature: effective(l) }))
    // Cold leads (15 to 28 days old) are shown only when they are quality leads.
    .filter((l) => l.temperature !== "cold" || l.score >= MIN_COLD_SCORE)
    // Only the user's own niches. A real estate user never sees other niches.
    .filter((l) => l.niche && wanted.has(norm(l.niche)))
    // Hot only users see hot leads only (no warm, no cold).
    .filter((l) => (hotOnly ? l.temperature === "hot" : true))
    // Chosen neighborhoods: keep leads in those areas, or leads for the whole city.
    .filter((l) => {
      if (wantedHoods.length === 0) return true;
      const a = norm(l.area ?? "");
      if (!a || a === norm(city)) return true;
      return wantedHoods.some((h) => a.includes(h));
    })
    .filter((l) => (filter === "all" ? true : l.temperature === filter));

  const chips: { key: string; label: string; href: string }[] = [
    { key: "all", label: "All", href: "/dashboard" },
    { key: "hot", label: "Hot", href: "/dashboard?temp=hot" },
    ...(hotOnly
      ? []
      : [
          { key: "warm", label: "Warm", href: "/dashboard?temp=warm" },
          { key: "cold", label: "Cold", href: "/dashboard?temp=cold" },
        ]),
  ];

  return (
    <>
      <h1 className="app-title">Your lead feed</h1>
      <p className="app-sub">
        {city} requests that match your niche{niches.length ? `: ${niches.join(", ")}` : ""}.
      </p>

      <div className="lf-bar" role="navigation" aria-label="Filter leads">
        {chips.map((c) => (
          <Link key={c.key} className="lf-chip" href={c.href} aria-current={filter === c.key ? "true" : undefined}>
            {c.label}
          </Link>
        ))}
      </div>

      {error ? (
        <div className="empty">
          <h2 style={{ fontSize: "1.4rem" }}>We could not load leads</h2>
          <p>Please refresh in a moment. If it keeps happening, contact support.</p>
        </div>
      ) : leads.length === 0 ? (
        <div className="empty">
          <span className="how-ico"><Icon name="inbox" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>No matching leads right now</h2>
          <p>New matches for your niche appear here after each daily scan.</p>
          <Link className="btn btn-outline btn-lg" href="/dashboard/settings">See your settings</Link>
        </div>
      ) : (
        <div className="lf-list">
          {leads.map((l) => {
            const parts = contactParts(l.contact);
            return (
              <article key={l.id} className="lf-card">
                <div className="lf-top">
                  <span className={`lf-badge ${l.temperature}`}>{l.temperature}</span>
                  {l.niche ? <span className="lf-tag">{l.niche}</span> : null}
                  <span className="lf-age">{ago(l.posted_at)}</span>
                </div>
                <p className="lf-text">{l.post_text}</p>
                <div className="lf-meta">
                  {l.area ? <span>Area: {l.area}</span> : null}
                  {l.budget && l.budget !== "Not found" ? <span>Budget: {l.budget}</span> : null}
                  {l.urgency && l.urgency !== "Not found" ? <span>Urgent</span> : null}
                  {l.poster ? <span>Posted by {l.poster}</span> : null}
                </div>
                <div className="lf-actions">
                  {parts.map((p, i) => <ContactButton key={p} part={p} first={i === 0} />)}
                  <a className="lf-act" href={l.source_url} target="_blank" rel="noopener noreferrer nofollow">View original post</a>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="lf-note">Leads 15 to 28 days old are marked cold. Good ones stay visible, and every lead is deleted once it is 28 days old.</p>
    </>
  );
}
