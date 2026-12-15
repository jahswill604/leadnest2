"use client";

import { useEffect, useState } from "react";
import ContactLink from "./ContactLink";
import { drafts, hasHoles, type IntentKind } from "@/lib/engine/lead-intent";
import type { ContactAction } from "@/lib/engine/contact-buttons";

// Feature 103: the messages to send for one lead. Two drafts: a short public comment, and a private message (DM or WhatsApp).
// The person writes their name and one line about what they do once; both are kept on this phone (localStorage, never sent to us)
// and fill every draft. Until then the gaps show as [brackets]. Nothing here looks up or guesses a contact: the WhatsApp and Call
// buttons exist only when a number is written in the post. Tapping them also marks the lead Contacted (ContactLink).
const NAME_KEY = "leadnest-sender-name";
const OFFER_KEY = "leadnest-sender-offer";

type Which = "comment" | "dm";

export default function MessageDrafts({
  leadId,
  kind,
  place,
  budget,
  postUrl,
  sourceName,
  actions,
}: {
  leadId: string;
  kind: IntentKind;
  place: string | null;
  budget: string | null;
  postUrl: string;
  sourceName: string;
  actions: ContactAction[];
}) {
  const [name, setName] = useState("");
  const [offer, setOffer] = useState("");
  const [copied, setCopied] = useState<Which | "">("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      setName(localStorage.getItem(NAME_KEY) ?? "");
      setOffer(localStorage.getItem(OFFER_KEY) ?? "");
    } catch {}
  }, []);

  const keep = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  };

  const d = drafts({ kind, name, offer, place, budget });
  const wa = actions.find((a) => a.kind === "whatsapp");
  const call = actions.find((a) => a.kind === "call");
  const profile = actions.find((a) => a.kind === "profile");
  const hasPhone = !!(wa || call);
  const webPost = /^https?:\/\//i.test(postUrl);
  const xId = sourceName === "X" ? /status\/(\d+)/.exec(postUrl)?.[1] : undefined;
  const xHref = xId ? `https://x.com/intent/post?in_reply_to=${xId}&text=${encodeURIComponent(d.comment)}` : "";

  const copy = async (which: Which, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setFailed(false);
      setCopied(which);
      setTimeout(() => setCopied(""), 2500);
    } catch {
      setFailed(true);
    }
  };

  const dmTitle = wa ? "WhatsApp message" : call ? "Text or WhatsApp message" : "Direct message (DM)";
  const dmNote = hasPhone ? "Their number is written in the post." : "Send this if their DMs are open. If they are not, use the public comment.";

  return (
    <section className="ld-card" aria-labelledby="ld-msg">
      <h2 id="ld-msg" className="ld-h">Message to send</h2>
      <p className="ld-sub">Fill in these two lines once. They are saved on this phone and used in every message.</p>

      <label className="ld-field">
        <span>Your name or business</span>
        <input
          value={name}
          maxLength={80}
          autoComplete="off"
          placeholder="For example: Ada from Bright Homes"
          onChange={(e) => {
            setName(e.target.value);
            keep(NAME_KEY, e.target.value);
          }}
        />
      </label>
      <label className="ld-field">
        <span>What you do, in one sentence</span>
        <input
          value={offer}
          maxLength={160}
          autoComplete="off"
          placeholder="For example: I sell and install solar panels."
          onChange={(e) => {
            setOffer(e.target.value);
            keep(OFFER_KEY, e.target.value);
          }}
        />
      </label>

      <div className="ld-draft">
        <div className="ld-draft-top">
          <strong>Public comment</strong>
          <span>Short. Keep phone numbers and prices out of public replies.</span>
        </div>
        <p className="ld-draft-text">{d.comment}</p>
        <div className="ld-draft-actions">
          <button type="button" className="lc-btn" onClick={() => copy("comment", d.comment)}>
            {copied === "comment" ? "Copied" : "Copy comment"}
          </button>
          {xHref ? (
            <a className="lc-btn ghost" href={xHref} target="_blank" rel="noopener noreferrer nofollow">
              Reply on X
              <span className="lc-sr"> (opens in a new tab)</span>
            </a>
          ) : webPost ? (
            <a className="lc-btn ghost" href={postUrl} target="_blank" rel="noopener noreferrer nofollow">
              Open the post to comment
              <span className="lc-sr"> (opens in a new tab)</span>
            </a>
          ) : null}
        </div>
      </div>

      <div className="ld-draft">
        <div className="ld-draft-top">
          <strong>{dmTitle}</strong>
          <span>{dmNote}</span>
        </div>
        <p className="ld-draft-text">{d.dm}</p>
        <div className="ld-draft-actions">
          <button type="button" className="lc-btn" onClick={() => copy("dm", d.dm)}>
            {copied === "dm" ? "Copied" : "Copy message"}
          </button>
          {wa ? (
            <ContactLink leadId={leadId} className="lc-btn wa" href={`${wa.href}?text=${encodeURIComponent(d.dm)}`} newTab>
              Send on WhatsApp
              <span className="lc-sr"> (opens in a new tab)</span>
            </ContactLink>
          ) : null}
          {call ? (
            <ContactLink leadId={leadId} className="lc-btn ghost" href={call.href} newTab={false}>
              Call
            </ContactLink>
          ) : null}
          {profile ? (
            <ContactLink leadId={leadId} className="lc-btn ghost" href={profile.href} newTab>
              Show profile
              <span className="lc-sr"> (opens in a new tab)</span>
            </ContactLink>
          ) : null}
        </div>
      </div>

      {hasHoles(d.comment) || hasHoles(d.dm) ? (
        <p className="ld-warn">The messages still have [brackets]. Fill in the two lines above, or change them before you send.</p>
      ) : null}
      {failed ? <p className="ld-warn">Copy did not work on this phone. Press and hold the text to copy it.</p> : null}
    </section>
  );
}
