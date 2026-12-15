import type { ReactNode } from "react";
import Link from "next/link";
import Icon, { type IconName } from "./Icon";
import SaveButton from "./SaveButton";
import ContactLink from "./ContactLink";
import HideButton from "./HideButton";
import { contactActions, type ContactAction } from "@/lib/engine/contact-buttons";
import { NICHES } from "@/lib/site";
import { ago, norm, sourceLabel, type Lead } from "@/lib/lead-view";
import "./lead-card.css";
import "./contacted-099.css";
import "./lead-detail-103.css";

const ICON: Record<ContactAction["kind"], IconName> = { call: "call", whatsapp: "whatsapp", post: "external", profile: "user" };
const isUrgent = (l: Lead) => !!l.urgency && l.urgency !== "Not found";

// One lead. Top: category, age and source on the left, the HOT / WARM / COLD label, then a three-dot menu ("Not relevant", feed only).
// Then the post, details, and the ways to reach the person: Call and WhatsApp when there is a number, then links to the post and to the
// poster's profile when we have them. The bottom row ends with the Save button, within thumb reach. Hot cards get a blue left edge.
// `children` is for extra controls under the card (the status picker on the Saved page).
// Feature 100: tapping a main contact button marks the lead Contacted (card dims).
// Feature 103: the category line and the post text open the lead detail page (/dashboard/lead/<id>), where the replies to copy live
// (comment and message, "Reply on X"). "Not relevant" moved from a button into the three-dot menu.
export default function LeadCard({
  lead: l,
  saved,
  contacted = false,
  showHide = false,
  children,
}: {
  lead: Lead;
  saved: boolean;
  contacted?: boolean;
  showHide?: boolean;
  children?: ReactNode;
}) {
  const actions = contactActions(l.contact, l.post_text, l.source_url);
  const reach = actions.filter((a) => a.kind === "call" || a.kind === "whatsapp");
  const links = actions.filter((a) => a.kind === "post" || a.kind === "profile");
  // No number: the profile is the best way to reach the person, so it becomes the main button.
  const main = reach.length === 0 ? links.filter((a) => a.kind === "profile") : reach;
  const rest = reach.length === 0 ? links.filter((a) => a.kind !== "profile") : links;
  const icon = NICHES.find((n) => norm(n.name) === norm(l.niche ?? ""))?.icon ?? "inbox";
  const open = `/dashboard/lead/${l.id}`;

  const inner = (a: ContactAction) => (
    <>
      <Icon name={ICON[a.kind]} size={18} />
      {a.label}
      {a.kind === "call" ? null : <span className="lc-sr"> (opens in a new tab)</span>}
    </>
  );

  const btn = (a: ContactAction, cls: string, track = false) =>
    track ? (
      <ContactLink key={a.kind} leadId={l.id} className={`lc-btn ${cls}`} href={a.href} newTab={a.kind !== "call"}>
        {inner(a)}
      </ContactLink>
    ) : (
      <a
        key={a.kind}
        className={`lc-btn ${cls}`}
        href={a.href}
        {...(a.kind === "call" ? {} : { target: "_blank", rel: "noopener noreferrer nofollow" })}
      >
        {inner(a)}
      </a>
    );

  return (
    <article className={`lc ${l.temperature}${contacted ? " lc-contacted" : ""}`}>
      <header className="lc-head">
        <span className="lc-mark" aria-hidden="true"><Icon name={icon} size={22} /></span>
        <Link className="lc-meta lc-open" href={open}>
          <strong>{l.niche ?? "Lead"}</strong>
          <span>{ago(l.posted_at)} · {sourceLabel(l.source)}{contacted ? " · Contacted" : ""}</span>
        </Link>
        <span className={`lf-badge ${l.temperature}`}>
          {l.temperature === "hot" ? <Icon name="flame" size={14} /> : null}
          {l.temperature}
        </span>
        {showHide && <HideButton leadId={l.id} />}
      </header>

      <Link className="lc-open lc-textlink" href={open}>
        <p className="lc-text">{l.post_text}</p>
        <span className="lc-more">Open lead <Icon name="arrow" size={14} /></span>
      </Link>

      {(l.area || (l.budget && l.budget !== "Not found") || isUrgent(l) || l.poster) && (
        <ul className="lc-tags" aria-label="Lead details">
          {l.area && <li><Icon name="pin" size={14} />{l.area}</li>}
          {l.budget && l.budget !== "Not found" && <li>Budget: {l.budget}</li>}
          {isUrgent(l) && <li className="urgent"><Icon name="zap" size={14} />Urgent</li>}
          {l.poster && <li><Icon name="user" size={14} />{l.poster}</li>}
        </ul>
      )}

      <div className="lc-actions">
        {main.length > 0 && <div className="lc-row">{main.map((a) => btn(a, a.kind === "whatsapp" ? "wa" : "main", true))}</div>}
        <div className="lc-tools">
          {rest.map((a) => btn(a, "ghost"))}
          <SaveButton leadId={l.id} saved={saved} />
        </div>
      </div>

      {children}
    </article>
  );
}
