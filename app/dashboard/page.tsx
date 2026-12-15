import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import Icon from "@/components/Icon";
import LeadCard from "@/components/LeadCard";
import { createServerSupabase } from "@/lib/supabase/server";
import { contactActions } from "@/lib/engine/contact-buttons";
import { LEAD_COLUMNS, PAGE_SIZE, ageDays, agoShort, effective, norm, shownCount, type Lead } from "@/lib/lead-view";
import "@/components/lead-feed.css";
import "@/components/feed-v2.css";
import "@/components/polish-097.css";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

type Params = { q?: string; temp?: string; cat?: string; area?: string; phone?: string; urgent?: string; today?: string };
type Search = Params & { n?: string };

// Owner rule (2026-12-11, feature 021): a cold lead is shown only if it is a quality lead (score 50 or more).
const MIN_COLD_SCORE = 50;

const isUrgent = (l: Lead) => !!l.urgency && l.urgency !== "Not found";
const hasPhone = (l: Lead) => contactActions(l.contact, l.post_text, l.source_url).some((a) => a.kind === "call" || a.kind === "whatsapp");

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Search> }) {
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
    .select(LEAD_COLUMNS)
    .eq("city", city)
    .order("posted_at", { ascending: false })
    .limit(1000);

  // Which of these leads this person has already saved (so the bookmark shows filled).
  const { data: savedRows } = await supabase.from("saved_leads").select("lead_id").eq("user_id", userId ?? "");
  const savedIds = new Set((savedRows ?? []).map((r: { lead_id: string }) => r.lead_id));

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

  // Only show a filter when it can change what the person sees: an option with no leads is hidden,
  // unless it is the one already selected (so it can always be cleared).
  const stats = [
    { label: "Last 24 hours", n: base.filter((l) => ageDays(l.posted_at) <= 0).length, on: today, to: href({ today: today ? "" : "1" }) },
    { label: "Urgent", n: base.filter(isUrgent).length, on: urgent, to: href({ urgent: urgent ? "" : "1" }) },
    { label: "With phone", n: base.filter(hasPhone).length, on: phone, to: href({ phone: phone ? "" : "1" }) },
  ].filter((s) => s.n > 0 || s.on);

  const tempCount = (t: string) => base.filter((l) => match(l, "temp") && (!t || l.temperature === t)).length;
  const tempOpts = ["", "hot", ...(hotOnly ? [] : ["warm", "cold"])].filter((t) => t === "" || tempCount(t) > 0 || temp === t);
  const showTemps = tempOpts.length > 2 || temp !== "";

  const catCount = (n: string) => base.filter((l) => match(l, "cat") && norm(l.niche ?? "") === norm(n)).length;
  const catOpts = niches.filter((n) => catCount(n) > 0 || cat === n);
  const showCats = catOpts.length > 1 || cat !== "";

  const noLeadsAtAll = !error && base.length === 0;

  // Only ONE row stays pinned (All/Hot/Warm/Cold plus a Filters button). Search, quick filters, category and area
  // open in a sheet from that button, so the feed keeps most of the screen. The badge counts everything set in the sheet.
  const showAreas = areas.length > 1;
  const activeFilters = [q, cat, area, phone, urgent, today].filter(Boolean).length;

  // Digest strip numbers come from everything this person can see, not from the current filters.
  const hotLeads = base.filter((l) => l.temperature === "hot");
  const newestHot = hotLeads[0]; // base is already newest first

  // Pages of 4. The `n` link value is how many cards to show; changing any filter starts again at 4.
  const shown = shownCount(p.n, leads.length);
  const visible = leads.slice(0, shown);
  const left = leads.length - shown;

  return (
    <div className="fv">
      <h1 className="fv-title">
        {city} ·{" "}
        <strong>{error ? "Your leads" : noLeadsAtAll ? "Your lead feed" : base.length === 1 ? "1 lead for you" : `${base.length} leads for you`}</strong>
      </h1>

      {!error && base.length > 0 && (
        <section className={`fv-digest${hotLeads.length === 0 ? " quiet" : ""}`} aria-label="Hot leads summary">
          <span className="fv-digest-ico" aria-hidden="true"><Icon name={hotLeads.length > 0 ? "flame" : "clock"} size={22} /></span>
          <div className="fv-digest-text">
            <strong>{hotLeads.length === 0 ? "No hot leads right now" : hotLeads.length === 1 ? "1 hot lead waiting" : `${hotLeads.length} hot leads waiting`}</strong>
            <span>{newestHot ? `Newest ${agoShort(newestHot.posted_at)}` : "We keep scanning. New ones show up here."}</span>
          </div>
          {hotLeads.length > 0 && temp !== "hot" && (
            <Link className="fv-digest-btn" href={href({ temp: "hot" })}>Review</Link>
          )}
        </section>
      )}

      {!error && base.length > 0 && (
        <div className="fv-sticky">
          {/* No key here on purpose: the sheet stays open while chips are tapped, and "Show N leads" updates live. */}
          <input id="fv-filters" type="checkbox" className="fv-tg" />
          <div className="fv-bar">
            {showTemps && (
              <nav className="fv-seg" aria-label="Filter by freshness">
                {tempOpts.map((t) => (
                  <Link key={t || "all"} href={href({ temp: t })} aria-current={temp === t ? "true" : undefined}>
                    {t ? t[0].toUpperCase() + t.slice(1) : "All"} <small>{tempCount(t)}</small>
                  </Link>
                ))}
              </nav>
            )}
            <label htmlFor="fv-filters" className={showTemps ? "fv-fbtn" : "fv-fbtn wide"}>
              <Icon name="sliders" size={22} />
              {!showTemps && <span aria-hidden="true">Search and filters</span>}
              <span className="lc-sr">Search and filters{activeFilters > 0 ? `, ${activeFilters} active` : ""}</span>
              {activeFilters > 0 && <span className="fv-badge" aria-hidden="true">{activeFilters}</span>}
            </label>
          </div>

          <label htmlFor="fv-filters" className="fv-scrim" aria-hidden="true" />
          <div className="fv-panel">
            <div className="fv-sheet-head">
              <strong>Search and filters</strong>
              <label htmlFor="fv-filters" className="fv-done">Done</label>
            </div>
            <div className="fv-sheet-body">
              <form className="fv-search" action="/dashboard" role="search">
                {Object.entries(current).map(([k, v]) => (k !== "q" && v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
                <button type="submit" className="fv-go" aria-label="Search"><Icon name="search" size={20} /></button>
                <input type="search" name="q" defaultValue={q} placeholder="Search words or area" aria-label="Search leads" />
              </form>
              {stats.length > 0 && (
                <div className="fv-group">
                  <p className="fv-label">Quick filters</p>
                  <div className="fv-wrap">
                    {stats.map((s) => (
                      <Link key={s.label} scroll={false} className="fv-chip" href={s.to} aria-current={s.on ? "true" : undefined}>
                        {s.label} <small>{s.n}</small>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {showCats && (
                <div className="fv-group">
                  <p className="fv-label">Category</p>
                  <div className="fv-wrap">
                    {["", ...catOpts].map((n) => (
                      <Link key={n || "all"} scroll={false} className="fv-chip" href={href({ cat: n })} aria-current={cat === n ? "true" : undefined}>
                        {n || "All categories"} <small>{n ? catCount(n) : base.filter((l) => match(l, "cat")).length}</small>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {showAreas && (
                <div className="fv-group">
                  <p className="fv-label">Area</p>
                  <div className="fv-wrap">
                    {["", ...areas].map((a) => (
                      <Link key={a || "all"} scroll={false} className="fv-chip" href={href({ area: a })} aria-current={area === a ? "true" : undefined}>
                        {a || "All areas"}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="fv-foot">
              {filtered && <Link scroll={false} className="fv-clear" href="/dashboard">Clear all</Link>}
              <label htmlFor="fv-filters" className="fv-show">{leads.length === 1 ? "Show 1 lead" : `Show ${leads.length} leads`}</label>
            </div>
          </div>
        </div>
      )}

      {!error && base.length > 0 && (
        <div className="fv-count">
          <span>{leads.length === 1 ? "1 lead" : `Showing ${shown} of ${leads.length} leads`}, newest first</span>
          {filtered && <Link href="/dashboard">Clear filters</Link>}
        </div>
      )}

      {error ? (
        <div className="empty">
          <h2 style={{ fontSize: "1.4rem" }}>We could not load your leads</h2>
          <p>Please refresh in a moment. If it keeps happening, contact us from the Help page.</p>
          <Link className="btn btn-outline btn-lg" href="/dashboard">Try again</Link>
        </div>
      ) : noLeadsAtAll ? (
        <div className="empty">
          <span className="how-ico"><Icon name="inbox" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>No leads yet</h2>
          <p>
            {niches.length > 0
              ? `Requests that match ${niches.length === 1 ? "your niche" : "your niches"} in ${city} will appear here as soon as we find them. Check back soon.`
              : "Choose your niches and we will show matching requests here."}
          </p>
          <Link className="btn btn-outline btn-lg" href="/dashboard/settings">Review your preferences</Link>
        </div>
      ) : leads.length === 0 ? (
        <div className="empty">
          <span className="how-ico"><Icon name="inbox" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>No leads match these filters</h2>
          <p>Try removing a filter to see more.</p>
          <Link className="btn btn-outline btn-lg" href="/dashboard">Clear filters</Link>
        </div>
      ) : (
        <>
          <div className="lf-list">
            {visible.map((l) => (
              <LeadCard key={l.id} lead={l} saved={savedIds.has(l.id)} />
            ))}
          </div>
          {left > 0 && (
            <div className="fv-more">
              <Link scroll={false} href={`${href({})}${href({}).includes("?") ? "&" : "?"}n=${shown + PAGE_SIZE}`}>
                Show {Math.min(PAGE_SIZE, left)} more
              </Link>
            </div>
          )}
        </>
      )}
      {!error && base.length > 0 && <p className="lf-note">Leads are removed once they are 28 days old.</p>}
    </div>
  );
}
