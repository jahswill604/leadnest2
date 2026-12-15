import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import Icon from "@/components/Icon";
import LeadCard from "@/components/LeadCard";
import StatusPicker from "@/components/StatusPicker";
import { createServerSupabase } from "@/lib/supabase/server";
import { LEAD_COLUMNS, STATUSES, STATUS_LABEL, effective, type Lead, type Status } from "@/lib/lead-view";
import "@/components/lead-feed.css";
import "@/components/feed-v2.css";
import "@/components/search-098.css";

export const metadata = { title: "Saved leads" };
export const dynamic = "force-dynamic";

type Row = { status: Status; leads: Lead | Lead[] | null };

// Leads the person saved, with where each one stands. A lead is removed from here when it expires (28 days) or when it is un-saved.
// The search box at the top works the same as on the Leads page (post words, area, category) and combines with the status filter.
export default async function SavedPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const p = await searchParams;
  const { userId } = await auth();
  const supabase = await createServerSupabase();

  const { data, error } = await supabase
    .from("saved_leads")
    .select(`status, created_at, leads(${LEAD_COLUMNS})`)
    .eq("user_id", userId ?? "")
    .order("created_at", { ascending: false })
    .limit(500);

  const all = ((data ?? []) as unknown as Row[])
    .map((r) => ({ status: (STATUSES as readonly string[]).includes(r.status) ? r.status : ("saved" as Status), lead: Array.isArray(r.leads) ? r.leads[0] : r.leads }))
    .filter((r): r is { status: Status; lead: Lead } => !!r.lead)
    .map((r) => ({ ...r, lead: { ...r.lead, temperature: effective(r.lead) } }));

  const q = (typeof p.q === "string" ? p.q : "").trim().slice(0, 60);
  const found = q ? all.filter((r) => `${r.lead.post_text} ${r.lead.area ?? ""} ${r.lead.niche ?? ""}`.toLowerCase().includes(q.toLowerCase())) : all;

  const counts = Object.fromEntries(STATUSES.map((s) => [s, found.filter((r) => r.status === s).length])) as Record<Status, number>;
  const wanted = STATUSES.find((s) => s === p.status) ?? "";
  const shown = wanted ? found.filter((r) => r.status === wanted) : found;
  const options = STATUSES.filter((s) => counts[s] > 0 || s === wanted);
  const href = (s: string, query = q) => {
    const sp = new URLSearchParams();
    if (s) sp.set("status", s);
    if (query) sp.set("q", query);
    const str = sp.toString();
    return str ? `/dashboard/saved?${str}` : "/dashboard/saved";
  };

  return (
    <div className="fv">
      <h1 className="app-title">Saved leads</h1>
      <p className="app-sub">Leads you saved, and where each one stands.</p>

      {error ? (
        <div className="empty" style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: "1.4rem" }}>We could not load your saved leads</h2>
          <p>Please refresh in a moment. If it keeps happening, contact us from the Help page.</p>
          <Link className="btn btn-outline btn-lg" href="/dashboard/saved">Try again</Link>
        </div>
      ) : all.length === 0 ? (
        <div className="empty" style={{ marginTop: 20 }}>
          <span className="how-ico"><Icon name="bookmark" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>Nothing saved yet</h2>
          <p>Tap the bookmark on a lead to keep it here, then mark it contacted, won or lost as you follow up.</p>
          <Link className="btn btn-outline btn-lg" href="/dashboard">Back to your leads</Link>
        </div>
      ) : (
        <>
          <form className="fv-find" action="/dashboard/saved" role="search">
            {wanted && <input type="hidden" name="status" value={wanted} />}
            <Icon name="search" size={20} />
            <input type="search" name="q" defaultValue={q} placeholder="Search saved leads" aria-label="Search saved leads" enterKeyHint="search" autoComplete="off" />
            {q && <Link className="fv-find-x" href={href(wanted, "")} aria-label="Clear search">&times;</Link>}
          </form>
          {options.length > 1 || wanted ? (
            <nav className="fv-row" aria-label="Filter by status">
              {["", ...options].map((s) => (
                <Link key={s || "all"} className="fv-chip" href={href(s)} aria-current={wanted === s ? "true" : undefined}>
                  {s ? STATUS_LABEL[s as Status] : "All"} <small>{s ? counts[s as Status] : found.length}</small>
                </Link>
              ))}
            </nav>
          ) : null}
          <div className="fv-count">
            <span>{shown.length === 1 ? "1 saved lead" : `${shown.length} saved leads`}</span>
          </div>
          {shown.length === 0 ? (
            <div className="empty">
              <h2 style={{ fontSize: "1.4rem" }}>{q ? "No saved leads match your search" : "No leads with this status"}</h2>
              <Link className="btn btn-outline btn-lg" href="/dashboard/saved">Show all saved leads</Link>
            </div>
          ) : (
            <div className="lf-list">
              {shown.map((r) => (
                <LeadCard key={r.lead.id} lead={r.lead} saved>
                  <StatusPicker leadId={r.lead.id} status={r.status} />
                </LeadCard>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
