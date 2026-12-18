import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import Icon from "@/components/Icon";
import LeadCard from "@/components/LeadCard";
import LeadFeed, { type FeedItem } from "@/components/LeadFeed";
import StatusPicker from "@/components/StatusPicker";
import { createServerSupabase } from "@/lib/supabase/server";
import { STATUSES, STATUS_LABEL, effective, type Lead, type Status } from "@/lib/lead-view";
import "@/components/lead-feed.css";
import "@/components/feed-v2.css";
import "@/components/search-098.css";

export const metadata = { title: "Saved leads" };
export const dynamic = "force-dynamic";

type Row = { status: Status; leads: Lead | Lead[] | null };

// Leads the person saved, with where each one stands. A lead is removed from here when it expires (28 days) or when it is un-saved.
// The search box is pinned at the top and filters while typing (post words, area, category), together with the status chips.
export default async function SavedPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const p = await searchParams;
  await auth();
  const supabase = await createServerSupabase();

  // The database function reads the person's id from their sign-in token and returns only their own saved leads.
  // The leads table itself can no longer be read directly from the browser.
  const { data, error } = await supabase.rpc("get_my_saved_leads");

  const all = ((data ?? []) as unknown as Row[])
    .map((r) => ({ status: (STATUSES as readonly string[]).includes(r.status) ? r.status : ("saved" as Status), lead: Array.isArray(r.leads) ? r.leads[0] : r.leads }))
    .filter((r): r is { status: Status; lead: Lead } => !!r.lead)
    .map((r) => ({ ...r, lead: { ...r.lead, temperature: effective(r.lead) } }));

  const counts = Object.fromEntries(STATUSES.map((s) => [s, all.filter((r) => r.status === s).length])) as Record<Status, number>;
  const wanted = STATUSES.find((s) => s === p.status) ?? "";
  const shown = wanted ? all.filter((r) => r.status === wanted) : all;
  const options = STATUSES.filter((s) => counts[s] > 0 || s === wanted);
  const href = (s: string) => (s ? `/dashboard/saved?status=${s}` : "/dashboard/saved");

  const items: FeedItem[] = shown.map((r) => ({
    id: r.lead.id,
    text: `${r.lead.post_text} ${r.lead.area ?? ""} ${r.lead.niche ?? ""} ${r.lead.poster ?? ""}`.toLowerCase(),
    node: (
      <LeadCard lead={r.lead} saved>
        <StatusPicker leadId={r.lead.id} status={r.status} />
      </LeadCard>
    ),
  }));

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
          {options.length > 1 || wanted ? (
            <nav className="fv-row" aria-label="Filter by status" style={{ marginTop: 14 }}>
              {["", ...options].map((s) => (
                <Link key={s || "all"} className="fv-chip" href={href(s)} aria-current={wanted === s ? "true" : undefined}>
                  {s ? STATUS_LABEL[s as Status] : "All"} <small>{s ? counts[s as Status] : all.length}</small>
                </Link>
              ))}
            </nav>
          ) : null}
          <LeadFeed
            items={items}
            pageSize={0}
            resetKey={wanted}
            placeholder="Search saved leads"
            label="Search saved leads"
            empty={
              <div className="empty">
                <h2 style={{ fontSize: "1.4rem" }}>No leads with this status</h2>
                <Link className="btn btn-outline btn-lg" href="/dashboard/saved">Show all saved leads</Link>
              </div>
            }
          />
        </>
      )}
    </div>
  );
}
