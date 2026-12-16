"use client";

import { useEffect, useState } from "react";
import AiComment from "./AiComment";
import ContactLink from "./ContactLink";
import { replies, type Reply } from "@/lib/engine/lead-replies";
import type { IntentKind } from "@/lib/engine/lead-intent";
import type { ContactAction } from "@/lib/engine/contact-buttons";
import "./lead-detail-103b.css";

// Feature 103b: the messages to send for one lead, ready to copy. A public post gets three: a comment, a comment for when their
// messages are closed, and a private message (DM or WhatsApp). A Market Square request gets one message. The messages work as they are.
// Optionally the person adds their name and one line about what they do: kept on this phone only (localStorage),
// and added to every message. The line is sent to the server only when they ask for an AI comment. Nothing here looks up or guesses a contact: WhatsApp and Call exist only when a number is in the post.
// Tapping WhatsApp, Call or Show profile also marks the lead Contacted (ContactLink).
const NAME_KEY = "leadnest-sender-name";
const OFFER_KEY = "leadnest-sender-offer";

export default function MessageDrafts({
  leadId,
  kind,
  listing,
  place,
  budget,
  postUrl,
  sourceName,
  actions,
}: {
  leadId: string;
  kind: IntentKind;
  listing: boolean;
  place: string | null;
  budget: string | null;
  postUrl: string;
  sourceName: string;
  actions: ContactAction[];
}) {
  const [name, setName] = useState("");
  const [offer, setOffer] = useState("");
  const [copied, setCopied] = useState<Reply["id"] | "">("");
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

  const list = replies({ kind, listing, place, budget, name, offer });
  const wa = actions.find((a) => a.kind === "whatsapp");
  const call = actions.find((a) => a.kind === "call");
  const profile = actions.find((a) => a.kind === "profile");
  const hasPhone = !!(wa || call);
  const webPost = /^https?:\/\//i.test(postUrl);
  const xId = sourceName === "X" ? /status\/(\d+)/.exec(postUrl)?.[1] : undefined;

  const copy = async (id: Reply["id"], text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setFailed(false);
      setCopied(id);
      setTimeout(() => setCopied(""), 2500);
    } catch {
      setFailed(true);
    }
  };

  const titleOf = (r: Reply) => {
    if (r.id !== "dm" && r.id !== "message") return r.title;
    return wa ? "WhatsApp message" : call ? "Text or WhatsApp message" : r.title;
  };
  const hintOf = (r: Reply) => ((r.id === "dm" || r.id === "message") && hasPhone ? "Their number is in the post." : r.hint);

  const extras = (r: Reply) => {
    if (r.id === "comment") {
      if (xId) {
        const href = `https://x.com/intent/post?in_reply_to=${xId}&text=${encodeURIComponent(r.text)}`;
        return (
          <a className="lc-btn ghost" href={href} target="_blank" rel="noopener noreferrer nofollow">
            Reply on X
            <span className="lc-sr"> (opens in a new tab)</span>
          </a>
        );
      }
      return webPost ? (
        <a className="lc-btn ghost" href={postUrl} target="_blank" rel="noopener noreferrer nofollow">
          Open the post to comment
          <span className="lc-sr"> (opens in a new tab)</span>
        </a>
      ) : null;
    }
    if (r.id === "dm" || r.id === "message") {
      return (
        <>
          {wa ? (
            <ContactLink leadId={leadId} className="lc-btn wa" href={`${wa.href}?text=${encodeURIComponent(r.text)}`} newTab>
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
        </>
      );
    }
    return null;
  };

  return (
    <section className="ld-card" aria-labelledby="ld-msg">
      <h2 id="ld-msg" className="ld-h">Message to send</h2>
      <p className="ld-sub">
        {listing ? "Copy this and send it to them." : "Comment on their post first, then send the private message. These are ready to copy."}
      </p>

      <AiComment leadId={leadId} offer={offer} />

      {list.map((r) => (
        <div className="ld-draft" key={r.id}>
          <div className="ld-draft-top">
            <strong>{titleOf(r)}</strong>
            <span>{hintOf(r)}</span>
          </div>
          <p className="ld-draft-text">{r.text}</p>
          <div className="ld-draft-actions">
            <button type="button" className="lc-btn" onClick={() => copy(r.id, r.text)}>
              {copied === r.id ? "Copied" : "Copy message"}
            </button>
            {extras(r)}
          </div>
        </div>
      ))}

      {failed ? <p className="ld-warn">Copy did not work on this phone. Press and hold the text to copy it.</p> : null}

      <details className="ld-optional">
        <summary>Add your name (optional)</summary>
        <p className="ld-sub">Added to every message. Saved on this phone. Your one-line description is also sent to the AI when you generate a comment.</p>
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
      </details>
    </section>
  );
}
