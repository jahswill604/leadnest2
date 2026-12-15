import type { ReactNode } from "react";
import Icon, { type IconName } from "./Icon";
import SaveButton from "./SaveButton";
import { contactActions, type ContactAction } from "@/lib/engine/contact-buttons";
import { NICHES } from "@/lib/site";
import { ago, areaParts, norm, sourceLabel, type Lead } from "@/lib/lead-view";
import "./lead-card.css";
import "./lead-card-v2.css";

const ICON: Record<ContactAction["kind"], IconName> = { call: "call", whatsapp: "whatsapp", post: "external", profile: "user" };
const HEAT = { hot: "Hot", warm: "Warm", cold: "Cold" } as const;
const isUrgent = (l: Lead) => !!l.urgency && l.urgency !== "Not found";
const newTab = (a: ContactAction) => (a.kind === "call" ? {} : { target: "_blank", rel: "noopener noreferrer nofollow" });

// Feature 097: slim lead card. Top: category, heat and age. Then the post, one grey line (where it was found, area, poster),
// budget and urgent tags, and one row of actions: the main way to reach the person (Call and WhatsApp when there is a number,
// otherwise the profile, otherwise the post), small icon buttons for the other links, and Save.
// `children` is for extra controls under the card (the status picker on the Saved page).
export default function LeadCard({ lead: l, saved, children }: { lead: Lead; saved: boolean; children?: ReactNode }) {
  const actions = contactActions(l.contact, l.post_text, l.source_url);
  const reach = actions.filter((a) => a.kind === "call" || a.kind === "whatsapp");
  const links = actions.filter((a) => a.kind === "post" || a.kind === "profile");
  // No number: the profile is the best way to reach the person, so it becomes the main button. No profile either: the post.
  const main = reach.length > 0 ? reach : links.length > 0 ? [links.find((a) => a.kind === "profile") ?? links[0]] : [];
  const side = links.filter((a) => !main.includes(a));
  const icon = NICHES.find((n) => norm(n.name) === norm(l.niche ?? ""))?.icon ?? "inbox";
  const where = [sourceLabel(l.source), ...new Set(areaParts(l.area)), l.poster].filter((x): x is string => !!x).join(" · ");
  const showBudget = !!l.budget && l.budget !== "Not found";

  return (
    <article className={`lc lc2 ${l.temperature}`}>
      <span className="lc2-edge" aria-hidden="true" />
      <header className="lc2-head">
        <span className="lc2-mark" aria-hidden="true"><Icon name={icon} size={18} /></span>
        <strong className="lc2-niche">{l.niche ?? "Lead"}</strong>
        <span className="lc2-when">
          <span className={`lc2-heat ${l.temperature}`}>{HEAT[l.temperature] ?? "Lead"}</span> · {ago(l.posted_at)}
        </span>
      </header>

      <p className="lc-text">{l.post_text}</p>
      <p className="lc2-meta">{where}</p>

      {(showBudget || isUrgent(l)) && (
        <ul className="lc-tags" aria-label="Lead details">
          {showBudget && <li>Budget: {l.budget}</li>}
          {isUrgent(l) && <li className="urgent"><Icon name="zap" size={14} />Urgent</li>}
        </ul>
      )}

      <div className="lc2-actions">
        {main.map((a) => (
          <a key={a.kind} className={`lc-btn ${a.kind === "whatsapp" ? "wa" : "main"}`} href={a.href} {...newTab(a)}>
            <Icon name={ICON[a.kind]} size={18} />
            {a.label}
            {a.kind === "call" ? null : <span className="lc-sr"> (opens in a new tab)</span>}
          </a>
        ))}
        {side.map((a) => (
          <a key={a.kind} className="lc2-ib" href={a.href} {...newTab(a)} aria-label={`${a.label} (opens in a new tab)`} title={a.label}>
            <Icon name={ICON[a.kind]} size={20} />
          </a>
        ))}
        <SaveButton leadId={l.id} saved={saved} />
      </div>

      {children}
    </article>
  );
}
