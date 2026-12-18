import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import Icon from "@/components/Icon";
import LeadCard from "@/components/LeadCard";
import LeadFeed, { type FeedItem } from "@/components/LeadFeed";
import { createServerSupabase } from "@/lib/supabase/server";
import { contactActions } from "@/lib/engine/contact-buttons";
import { PAGE_SIZE, ageDays, effective, norm, type Lead } from "@/lib/lead-view";
import { PRO_DAYS, PRO_PRICE_NAIRA, TRIAL_DAYS, isTrialPlan, proEnded } from "@/lib/plans";
import { trialDaysLeft } from "@/lib/onboarding-gate";
import { feedCity, feedNiches } from "@/lib/feed-scope";
import { getOwnerView } from "@/lib/owner-view";
import { readCatalog } from "@/lib/niche-catalog";
import "@/components/lead-feed.css";
import "@/components/feed-v2.css";
import "@/components/polish-097.css";
import "@/components/dash-098.css";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

type Params = { temp?: string; cat?: string; area?: string; phone?: string; urgent?: string; today?: string; city?: string };

// Owner rule (2026-12-11, feature 021): a cold lead is shown only if it is a quality lead (score 50 or more).
const MIN_COLD_SCORE = 50;
// The browser filters while typing, so the page sends the newest leads that match the tab and filters (not thousands).
const MAX_SENT = 200;

const isUrgent = (l: Lead) => !!l.urgency && l.urgency !== "Not found";
const hasPhone = (l: Lead) => contactActions(l.contact, l.post_text, l.source_url).some((a) => a.kind === "call" || a.kind === "whatsapp");

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const { userId } = await auth();
  const supabase = await createServerSupabase();

  const { data: profile } = await supabase
    .from("profiles")
    .select("niches, neighborhoods, temperature, city, business_city, plan, plan_expires_at, trial_ends_at")
    .eq("user_id", userId ?? "")
    .maybeSingle();

  // Feature 108b: a trial or paid Pro that has run out. New leads are closed until the person pays. Saved leads stay open.
  // Older Free accounts (plan = 'free') and the owner (Pro with no end date) are never ended, so they pass this check.
  // This screen check only gives the friendly message. The same rule is enforced in the database by get_my_leads(), so it is a real lock.
  if (proEnded(profile?.plan, profile?.plan_expires_at)) {
    const wasTrial = isTrialPlan(profile?.trial_ends_at, profile?.plan_expires_at);
    return (
      <div className="fv">
        <h1 className="lc-sr">{wasTrial ? "Your trial has ended" : "Your Pro time has ended"}</h1>
        <div className="empty">
          <span className="how-ico"><Icon name="inbox" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>{wasTrial ? `Your ${TRIAL_DAYS}-day trial has ended` : "Your Pro time has ended"}</h2>
          <p>
            Pay for Pro to get new leads again: ₦{PRO_PRICE_NAIRA.toLocaleString("en-NG")} for {PRO_DAYS} days. Your saved leads stay open.
          </p>
          <Link className="btn btn-lg" href="/dashboard/settings#plan">Pay for Pro</Link>
          <p style={{ marginTop: 14 }}>
            <Link className="text-link" href="/dashboard/saved">Open your saved leads</Link>
          </p>
        </div>
      </div>
    );
  }

  // Feature 113: what the owner listed decides what people see. The two owner switches only ever apply to the owner's login.
  const [view, catalog, openRes] = await Promise.all([
    getOwnerView(userId),
    readCatalog(),
    supabase.from("open_locations").select("city"),
  ]);
  const listedCities = ((openRes.data ?? []) as { city: string }[]).map((r) => r.city);
  const picked: string[] = profile?.niches ?? [];
  const shownNiches = feedNiches(picked, catalog, view.allNiches);
  const hoods: string[] = profile?.neighborhoods ?? [];
  const hotOnly = profile?.temperature === "hot";
  const city = feedCity(profile?.business_city, profile?.city, listedCities);
  const place = view.allPlaces ? "all cities" : city;
  // Feature 109d: days left on a running free trial (null for paid Pro, the owner and everyone else), for the "no leads yet" screen.
  const daysLeft = trialDaysLeft(profile?.plan, profile?.trial_ends_at, profile?.plan_expires_at);

  // Leads come from the database function get_my_leads(), not from the leads table. The function reads the person's id from their
  // sign-in token and checks plan, niche limit and city again, so a signed-in person cannot read more by calling the database directly.
  // It also hides anything 28 days old or older, and stored cold leads that score below 50. The newest 1000 come back; this page filters them.
  const { data, error } = await supabase.rpc("get_my_leads", {
    p_city: view.allPlaces ? null : city,
    p_niches: shownNiches,
    p_limit: 1000,
  });

  // Which of these leads this person has already saved or contacted (so the bookmark shows filled and contacted cards dim).
  const { data: savedRows } = await supabase.from("saved_leads").select("lead_id, status").eq("user_id", userId ?? "");
  const savedList = (savedRows ?? []) as { lead_id: string; status: string }[];
  const savedIds = new Set(savedList.map((r) => r.lead_id));
  const contactedIds = new Set(savedList.filter((r) => r.status === "contacted").map((r) => r.lead_id));

  // Feature 100: leads this person marked "Not relevant". A failed read means nothing is hidden.
  const { data: hiddenRows } = await supabase.from("hidden_leads").select("lead_id").eq("user_id", userId ?? "");
  const hiddenIds = new Set(((hiddenRows ?? []) as { lead_id: string }[]).map((r) => r.lead_id));

  const wanted = shownNiches ? new Set(shownNiches.map(norm)) : null;
  const wantedHoods = hoods.map(norm);

  type CityLead = Lead & { city: string | null };
  const rows = ((data ?? []) as unknown as CityLead[]);
  const base = rows
    .map((l) => ({ ...l, temperature: effective(l) }))
    .filter((l) => !hiddenIds.has(l.id))
    .filter((l) => l.temperature !== "cold" || l.score >= MIN_COLD_SCORE)
    .filter((l) => !!l.niche && (!wanted || wanted.has(norm(l.niche))))
    .filter((l) => (hotOnly ? l.temperature === "hot" : true))
    .filter((l) => {
      // Neighborhoods are Port Harcourt names, so they only narrow Port Harcourt leads.
      if (wantedHoods.length === 0 || norm(l.city ?? "") !== norm("Port Harcourt")) return true;
      const a = norm(l.area ?? "");
      if (!a || a === norm(city)) return true;
      return wantedHoods.some((h) => a.includes(h));
    });

  const temp = p.temp === "hot" || p.temp === "warm" || p.temp === "cold" ? p.temp : "";
  // With "see every niche" on, the category filter offers every niche that has a lead.
  const niches: string[] = shownNiches ?? [...new Set(base.map((l) => l.niche as string))].sort();
  const cityOpts = view.allPlaces ? [...new Set(base.map((l) => l.city).filter((c): c is string => !!c))].sort() : [];
  const town = cityOpts.find((c) => c === p.city) ?? "";
  const cat = niches.find((n) => norm(n) === norm(p.cat ?? "")) ?? "";
  const areas = [...new Set(base.map((l) => l.area).filter((a): a is string => !!a))].sort();
  const area = areas.find((a) => a === p.area) ?? "";
  const phone = p.phone === "1" ? "1" : "";
  const urgent = p.urgent === "1" ? "1" : "";
  const today = p.today === "1" ? "1" : "";
  const current: Params = { temp, cat, area, phone, urgent, today, city: town };

  const href = (change: Params) => {
    const s = new URLSearchParams();
    Object.entries({ ...current, ...change }).forEach(([k, v]) => v && s.set(k, v));
    const str = s.toString();
    return str ? `/dashboard?${str}` : "/dashboard";
  };

  // `skip` leaves one filter out, so each button can show how many leads it would give.
  const match = (l: Lead, skip?: keyof Params) =>
    (skip === "temp" || !temp || l.temperature === temp) &&
    (skip === "cat" || !cat || norm(l.niche ?? "") === norm(cat)) &&
    (!area || l.area === area) &&
    (skip === "city" || !town || (l as CityLead).city === town) &&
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

  const showAreas = areas.length > 1;
  const activeFilters = [cat, area, phone, urgent, today, town].filter(Boolean).length;

  // Feature 098: ONE pinned block = tabs + Filters button + search box. The search box and the cards are in <LeadFeed> (client),
  // which filters while typing and adds cards in place on "Show more". This `bar` is the server-rendered part inside the pinned block.
  const bar = (
    <>
      {/* No key here on purpose: the sheet stays open while chips are tapped, and "Show N leads" updates live. */}
      <input id="fv-filters" type="checkbox" className="fv-tg" />
      <div className="fv-bar">
        {showTemps && (
          <nav className="fv-seg" aria-label="Filter by freshness">
            {tempOpts.map((t) => (
              <Link key={t || "all"} href={href({ temp: t })} scroll={false} aria-current={temp === t ? "true" : undefined}>
                {t === "hot" && <Icon name="flame" size={14} />}
                {t ? t[0].toUpperCase() + t.slice(1) : "All"} <small>{tempCount(t)}</small>
              </Link>
            ))}
          </nav>
        )}
        <label htmlFor="fv-filters" className={showTemps ? "fv-fbtn" : "fv-fbtn wide"}>
          <Icon name="sliders" size={22} />
          {!showTemps && <span aria-hidden="true">Filters</span>}
          <span className="lc-sr">Filters{activeFilters > 0 ? `, ${activeFilters} active` : ""}</span>
          {activeFilters > 0 && <span className="fv-badge" aria-hidden="true">{activeFilters}</span>}
        </label>
      </div>

      <label htmlFor="fv-filters" className="fv-scrim" aria-hidden="true" />
      <div className="fv-panel">
        <div className="fv-sheet-head">
          <strong>Filters</strong>
          <label htmlFor="fv-filters" className="fv-done">Done</label>
        </div>
        <div className="fv-sheet-body">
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
          {cityOpts.length > 1 && (
            <div className="fv-group">
              <p className="fv-label">City</p>
              <div className="fv-wrap">
                {["", ...cityOpts].map((c) => (
                  <Link key={c || "all"} scroll={false} className="fv-chip" href={href({ city: c })} aria-current={town === c ? "true" : undefined}>
                    {c || "All cities"} <small>{base.filter((l) => match(l, "city") && (!c || l.city === c)).length}</small>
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
    </>
  );

  // With every city on, each card also says which city the lead is from.
  const withCity = (l: CityLead): CityLead => {
    if (!view.allPlaces || !l.city) return l;
    return { ...l, area: l.area && norm(l.area) !== norm(l.city) ? `${l.area}, ${l.city}` : l.city };
  };
  const items: FeedItem[] = leads.slice(0, MAX_SENT).map((l) => ({
    id: l.id,
    text: `${l.post_text} ${l.area ?? ""} ${l.city ?? ""} ${l.niche ?? ""} ${l.poster ?? ""}`.toLowerCase(),
    node: <LeadCard lead={withCity(l)} saved={savedIds.has(l.id)} contacted={contactedIds.has(l.id)} showHide />,
  }));

  return (
    <div className="fv">
      <h1 className="lc-sr">{error ? "Your leads" : `Leads in ${place}`}</h1>

      {error ? (
        <div className="empty">
          <h2 style={{ fontSize: "1.4rem" }}>We could not load your leads</h2>
          <p>Please refresh in a moment. If it keeps happening, contact us from the Help page.</p>
          <Link className="btn btn-outline btn-lg" href="/dashboard">Try again</Link>
        </div>
      ) : noLeadsAtAll ? (
        // Feature 109d: the screen a person sees right after onboarding, before the first lead matches. It says they are set up,
        // what we are looking for, and (on a free trial) how many days are left.
        <div className="empty">
          <span className="how-ico"><Icon name="inbox" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>{niches.length > 0 ? "You are all set" : "Choose your niches"}</h2>
          <p>
            {niches.length > 0
              ? `We are looking for requests that match ${niches.length <= 3 ? niches.join(", ") : "your niches"} in ${place}. They will appear here as soon as we find them. Check back soon.`
              : "Choose your niches and we will show matching requests here."}
          </p>
          {daysLeft !== null && (
            <p>
              Your free trial is running: {daysLeft} {daysLeft === 1 ? "day" : "days"} left.
            </p>
          )}
          <Link className="btn btn-outline btn-lg" href={niches.length > 0 ? "/dashboard/settings" : "/onboarding"}>
            {niches.length > 0 ? "Review your preferences" : "Choose your niches"}
          </Link>
        </div>
      ) : (
        <LeadFeed
          bar={bar}
          items={items}
          pageSize={PAGE_SIZE}
          resetKey={`${temp}|${cat}|${area}|${phone}|${urgent}|${today}|${town}`}
          placeholder={`Search ${place} leads`}
          label="Search leads"
          empty={
            <div className="empty">
              <span className="how-ico"><Icon name="inbox" size={26} /></span>
              <h2 style={{ fontSize: "1.4rem" }}>No leads match these filters</h2>
              <p>Try removing a filter to see more.</p>
              <Link className="btn btn-outline btn-lg" href="/dashboard">Clear filters</Link>
            </div>
          }
        />
      )}
      {!error && base.length > 0 && <p className="lf-note">Leads are removed once they are 28 days old.</p>}
    </div>
  );
}
