import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import Icon from "@/components/Icon";
import { createServerSupabase } from "@/lib/supabase/server";
import { contactActions } from "@/lib/engine/contact-buttons";
import "@/components/lead-feed.css";
import "@/components/lead-actions.css";
import "@/components/feed-v2.css";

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

type Params = { q?: string; temp?: string; cat?: string; area?: string; phone?: string; urgent?: string; today?: string };

// "Real estate", "real-estate" and "Real_Estate" all become "realestate".
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const ageDays = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

// Owner rule (2026-12-11, feature 021): a cold lead is shown only if it is a quality lead (score 50 or more).
const MIN_COLD_SCORE = 50;

function ago(iso: string) {
  const hours = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (hours < 1) return "Just now";
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = ageDays(iso);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

// Owner rule (2026-12-11): up to 7 days hot, 8 to 14 days warm, 15 to 28 days cold (still shown if quality).
function effective(l: Lead): Temp {
  const d = ageDays(l.posted_at);
  if (d > 14) return "cold";
  if (d > 7) return "warm";
  return l.temperature === "hot" ? "hot" : "warm";
}

const isUrgent = (l: Lead) => !!l.urgency && l.urgency !== "Not found";
const hasPhone = (l: Lead) => contactActions(l.contact, l.post_text, l.source_url).some((a) => a.kind === "call" || a.kind === "whatsapp");

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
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
  const city: string = profile?.city || "Port Harcourt";

  // Row level security already hides anything 28 days old or older, and stored cold leads that score below 50.
  const { data, error } = await supabase
    .from("leads")
    .select("id, source, source_url, post_text, poster, contact, niche, area, budget, urgency, posted_at, score, temperature")
    .eq("city", city)
    .order("posted_at", { ascending: false })
    .limit(1000);

  const wanted = new Set(niches.map(norm));
  const wantedHoods = hoods.map(norm);

  const base = ((data ?? []) as Lead[])
    .map((l) => ({ ...l, temperature: effective(l) }))
    .filter((l) => l.temperature !== "cold" || l.score >= MIN_COLD_SCORE)
    .filter((l) => l.niche && wanted.has(norm(l.niche)))
    .filter((l) => (hotOnly ? l.temperature === "hot" : true))
    .filter((l) => {
      if (wantedHoods.length === 0) return true;
      const a = norm(l.area ?? "");
      if (!a || a === norm(city)) return true;
      return wantedHoods.some((h) => a.includes(h));
    });

  const q = (typeof p.q === "string" ? p.q : "").trim().slice(0, 60);
  const temp = p.temp === "hot" || p.temp === "warm" || p.temp === "cold" ? p.temp : "";
  const cat = niches.find((n) => norm(n) === norm(p.cat ?? "")) ?? "";
  const areas = [...new Set(base.map((l) => l.area).filter((a): a is string => !!a))].sort();
  const area = areas.find((a) => a === p.area) ?? "";
  const phone = p.phone === "1" ? "1" : "";
  const urgent = p.urgent === "1" ? "1" : "";
  const today = p.today === "1" ? "1" : "";
  const current: Params = { q, temp, cat, area, phone, urgent, today };

  const href = (change: Params) => {
    const s = new URLSearchParams();
    Object.entries({ ...current, ...change }).forEach(([k, v]) => v && s.set(k, v));
    const str = s.toString();
    return str ? `/dashboard?${str}` : "/dashboard";
  };

  // `skip` leaves one filter out, so each button can show how many leads it would give.
  const match = (l: Lead, skip?: keyof Params) =>
    (!q || `${l.post_text} ${l.area ?? ""} ${l.niche ?? ""}`.toLowerCase().includes(q.toLowerCase())) &&
    (skip === "temp" || !temp || l.temperature === temp) &&
    (skip === "cat" || !cat || norm(l.niche ?? "") === norm(cat)) &&
    (!area || l.area === area) &&
    (!phone || hasPhone(l)) &&
    (!urgent || isUrgent(l)) &&
    (!today || ageDays(l.posted_at) <= 0);

  const leads = base.filter((l) => match(l));
  const filtered = Object.values(current).some(Boolean);

  const stats = [
    { label: "Last 24 hours", n: base.filter((l) => ageDays(l.posted_at) <= 0).length, on: today, to: href({ today: today ? "" : "1" }) },
    { label: "Urgent", n: base.filter(isUrgent).length, on: urgent, to: href({ urgent: urgent ? "" : "1" }) },
    { label: "With phone", n: base.filter(hasPhone).length, on: phone, to: href({ phone: phone ? "" : "1" }) },
  ];
  const temps = ["", "hot", ...(hotOnly ? [] : ["warm", "cold"])];

  return (
    <div className="fv">
      <header className="fv-hero">
        <p className="fv-city">{city}</p>
        <h1>{base.length === 1 ? "1 lead for you" : `${base.length} leads for you`}</h1>
        <div className="fv-stats">
          {stats.map((s) => (
            <Link key={s.label} href={s.to} className="fv-stat" aria-current={s.on ? "true" : undefined}>
              <strong>{s.n}</strong>
              <span>{s.label}</span>
            </Link>
          ))}
        </div>
      </header>

      <form className="fv-search" action="/dashboard" role="search">
        {Object.entries(current).map(([k, v]) => (k !== "q" && v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
        <input type="search" name="q" defaultValue={q} placeholder="Search words or area" aria-label="Search leads" />
        <button type="submit">Search</button>
      </form>

      <nav className="fv-seg" aria-label="Filter by freshness">
        {temps.map((t) => (
          <Link key={t || "all"} href={href({ temp: t })} aria-current={temp === t ? "true" : undefined}>
            {t ? t[0].toUpperCase() + t.slice(1) : "All"} <small>{base.filter((l) => match(l, "temp") && (!t || l.temperature === t)).length}</small>
          </Link>
        ))}
      </nav>

      {niches.length > 0 && (
        <nav className="fv-row" aria-label="Filter by category">
          {["", ...niches].map((n) => (
            <Link key={n || "all"} className="fv-chip" href={href({ cat: n })} aria-current={cat === n ? "true" : undefined}>
              {n || "All categories"} <small>{base.filter((l) => match(l, "cat") && (!n || norm(l.niche ?? "") === norm(n))).length}</small>
            </Link>
          ))}
        </nav>
      )}

      {areas.length > 1 && (
        <nav className="fv-row" aria-label="Filter by area">
          {["", ...areas].map((a) => (
            <Link key={a || "all"} className="fv-chip" href={href({ area: a })} aria-current={area === a ? "true" : undefined}>
              {a || "All areas"}
            </Link>
          ))}
        </nav>
      )}

      <div className="fv-count">
        <span>{leads.length} shown, newest first</span>
        {filtered && <Link href="/dashboard">Clear filters</Link>}
      </div>

      {error ? (
        <div className="empty">
          <h2 style={{ fontSize: "1.4rem" }}>We could not load leads</h2>
          <p>Refresh in a moment. If it keeps happening, contact support.</p>
        </div>
      ) : leads.length === 0 ? (
        <div className="empty">
          <span className="how-ico"><Icon name="inbox" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>No matching leads</h2>
          <p>{filtered ? "Try removing a filter." : "New matches for your niche appear here after each scan."}</p>
          <Link className="btn btn-outline btn-lg" href={filtered ? "/dashboard" : "/dashboard/settings"}>
            {filtered ? "Clear filters" : "See your settings"}
          </Link>
        </div>
      ) : (
        <div className="lf-list">
          {leads.map((l) => (
            <article key={l.id} className="fv-card">
              <div className="fv-top">
                <span className="fv-mark" aria-hidden="true">{(l.niche ?? "L")[0].toUpperCase()}</span>
                <div>
                  <strong>{l.niche}</strong>
                  <span>{ago(l.posted_at)}</span>
                </div>
                <span className={`lf-badge ${l.temperature}`}>{l.temperature}</span>
              </div>
              <p className="fv-text">{l.post_text}</p>
              <div className="fv-tags">
                {l.area && <span>{l.area}</span>}
                {l.budget && l.budget !== "Not found" && <span>Budget: {l.budget}</span>}
                {isUrgent(l) && <span className="fv-urgent">Urgent</span>}
                {l.poster && <span>{l.poster}</span>}
              </div>
              <div className="lf-actions">
                {contactActions(l.contact, l.post_text, l.source_url).map((a, i) => (
                  <a
                    key={a.kind}
                    className={`lf-act${i === 0 ? " primary" : ""}${a.kind === "whatsapp" ? " wa" : ""}`}
                    href={a.href}
                    {...(a.kind === "call" ? {} : { target: "_blank", rel: "noopener noreferrer nofollow" })}
                  >
                    {a.label}
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="lf-note">Leads are removed once they are 28 days old.</p>
    </div>
  );
}
