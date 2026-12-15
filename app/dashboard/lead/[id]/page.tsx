import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import Icon from "@/components/Icon";
import SaveButton from "@/components/SaveButton";
import HideButton from "@/components/HideButton";
import MessageDrafts from "@/components/MessageDrafts";
import MarkContacted from "@/components/MarkContacted";
import BackLink from "@/components/BackLink";
import { createServerSupabase } from "@/lib/supabase/server";
import { contactActions } from "@/lib/engine/contact-buttons";
import { leadIntent } from "@/lib/engine/lead-intent";
import { practice } from "@/lib/engine/lead-replies";
import { LEAD_COLUMNS, ago, ageDays, effective, norm, sourceLabel, type Lead } from "@/lib/lead-view";
import { NICHES, SITE } from "@/lib/site";
import "@/components/lead-card.css";
import "@/components/contacted-099.css";
import "@/components/lead-detail-103.css";
import "@/components/lead-detail-103b.css";

// Feature 103 / 103b: lead detail page. Order: what they want (read from the words of the post), their exact post, the messages to
// send (comment, comment if their messages are closed, private message; ready to copy), tips for THIS lead, Save and "I contacted them".
// "Not relevant" is in the three-dot menu in the header (card and this page), with Undo.
// Row level security decides what can be read: a lead older than 28 days, or one that was removed, shows "no longer available".
export const metadata = { title: "Lead" };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Gone() {
  return (
    <div className="ld">
      <BackLink />
      <div className="ld-card ld-gone">
        <h1 className="ld-title">This lead is no longer available</h1>
        <p className="ld-sub">Leads are removed once they are 28 days old, or when they are taken down.</p>
        <Link className="btn btn-lg" href="/dashboard">See your leads</Link>
      </div>
    </div>
  );
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return <Gone />;

  const { userId } = await auth();
  const supabase = await createServerSupabase();

  const { data } = await supabase.from("leads").select(LEAD_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return <Gone />;
  const raw = data as Lead;
  const l: Lead = { ...raw, temperature: effective(raw) };

  const { data: savedRow } = await supabase
    .from("saved_leads")
    .select("status")
    .eq("user_id", userId ?? "")
    .eq("lead_id", id)
    .maybeSingle();
  // A failed read of hidden_leads means "not hidden".
  const { data: hiddenRow } = await supabase
    .from("hidden_leads")
    .select("lead_id")
    .eq("user_id", userId ?? "")
    .eq("lead_id", id)
    .maybeSingle();

  const saved = !!savedRow;
  const contacted = savedRow?.status === "contacted";
  const hidden = !!hiddenRow;
  const actions = contactActions(l.contact, l.post_text, l.source_url);
  const intent = leadIntent(l.post_text);
  const icon = NICHES.find((n) => norm(n.name) === norm(l.niche ?? ""))?.icon ?? "inbox";
  const source = sourceLabel(l.source);
  const listing = source === "Market Square Africa";
  const budget = l.budget && l.budget !== "Not found" ? l.budget : null;
  const urgent = !!l.urgency && l.urgency !== "Not found";
  const place = l.area && norm(l.area) !== norm(SITE.city) ? l.area : null;
  const old = ageDays(l.posted_at) >= 8;
  const when = new Date(l.posted_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const webPost = /^https?:\/\//i.test(l.source_url);
  const hasPhone = actions.some((a) => a.kind === "call" || a.kind === "whatsapp");
  const tips = practice({ listing, urgent, old, hasPhone });

  return (
    <div className="ld">
      <BackLink />

      <header className="ld-head">
        <span className="lc-mark" aria-hidden="true"><Icon name={icon} size={22} /></span>
        <div className="ld-headtext">
          <h1 className="ld-title">{l.niche ?? "Lead"}</h1>
          <p className="ld-kicker">{ago(l.posted_at)} · {source}</p>
        </div>
        <span className={`ld-badge ${l.temperature}`}>
          {l.temperature === "hot" ? <Icon name="flame" size={14} /> : null}
          {l.temperature}
        </span>
        <HideButton leadId={l.id} detail initiallyHidden={hidden} />
      </header>

      {hidden ? (
        <p className="ld-hidden" role="status">You marked this lead as not relevant. Use the three dots to show it again.</p>
      ) : null}

      <section className={`ld-card ${l.temperature}`} aria-labelledby="ld-want">
        <h2 id="ld-want" className="ld-h">What they want</h2>
        <p className="ld-intent">{intent.headline}</p>
        <p className="ld-note">Read from the words in the post. Check the post below before you reply.</p>
        <ul className="ld-facts">
          {l.area ? <li><span>Area</span><strong>{l.area}</strong></li> : null}
          {budget ? <li><span>Budget</span><strong>{budget}</strong></li> : null}
          {urgent ? <li><span>Urgency</span><strong>Urgent</strong></li> : null}
          {l.poster ? <li><span>Posted by</span><strong>{l.poster}</strong></li> : null}
          <li><span>Lead score</span><strong>{l.score} out of 100</strong></li>
        </ul>
      </section>

      <section className="ld-card" aria-labelledby="ld-post">
        <h2 id="ld-post" className="ld-h">Their post</h2>
        <blockquote className="ld-quote">{l.post_text}</blockquote>
        <p className="ld-meta">Posted {when} on {source}</p>
        {webPost ? (
          <a className="lc-btn ghost" href={l.source_url} target="_blank" rel="noopener noreferrer nofollow">
            <Icon name="external" size={18} />
            Open the original post
            <span className="lc-sr"> (opens in a new tab)</span>
          </a>
        ) : null}
      </section>

      <MessageDrafts
        leadId={l.id}
        kind={intent.kind}
        listing={listing}
        place={place}
        budget={budget}
        postUrl={l.source_url}
        sourceName={source}
        actions={actions}
      />

      <section className="ld-card" aria-labelledby="ld-tips">
        <h2 id="ld-tips" className="ld-h">Best practice for this lead</h2>
        <ul className="ld-tips">
          {tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <div className="ld-foot">
        <SaveButton leadId={l.id} saved={saved} />
        <p>{saved ? "Saved. Find it in Saved, where you can track it." : "Save this lead to track it in Saved."}</p>
      </div>
      <MarkContacted leadId={l.id} done={contacted} />
    </div>
  );
}
