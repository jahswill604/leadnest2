"use client";

import { useEffect, useRef, useState } from "react";
import ContactLink from "./ContactLink";
import { writeDrafts, type Drafts } from "@/app/dashboard/comment-action";
import { replies, type Reply } from "@/lib/engine/lead-replies";
import type { IntentKind } from "@/lib/engine/lead-intent";
import type { ContactAction } from "@/lib/engine/contact-buttons";
import "./lead-detail-103b.css";

// Feature 103b: the messages to send for one lead. AI writes them when the lead is opened (kept on this phone, so reopening is free);
// the standard wording shows if AI fails. One tap copies and opens the place to send. The optional name and one-line description are
// saved on this phone and sent to the AI. WhatsApp, Text and Call exist only when a number is in the post.
// Tapping WhatsApp, Text, Call or the profile button also marks the lead Contacted (ContactLink).
const NAME_KEY = "leadnest-sender-name";
const OFFER_KEY = "leadnest-sender-offer";

const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};
const keep = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};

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
  const [ai, setAi] = useState<Drafts | null>(null);
  const [busy, setBusy] = useState(true);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState<Reply["id"] | "">("");
  const used = useRef("");

  const load = async (n: string, o: string, fresh = false) => {
    const sig = JSON.stringify([n, o]);
    used.current = sig;
    setNote("");
    const cacheKey = `leadnest-ai-${leadId}`;
    if (!fresh) {
      try {
        const c = JSON.parse(read(cacheKey));
        if (c.sig === sig) {
          setAi(c.drafts);
          setBusy(false);
          return;
        }
      } catch {}
    }
    setBusy(true);
    setAi(null);
    try {
      const r = await writeDrafts(leadId, o, n);
      if (used.current !== sig) return;
      if (r.ok) {
        setAi(r.drafts);
        keep(cacheKey, JSON.stringify({ sig, drafts: r.drafts }));
      } else setNote(r.error);
    } catch {
      setNote("Could not reach the server, so the standard wording is shown.");
    }
    setBusy(false);
  };

  useEffect(() => {
    const n = read(NAME_KEY);
    const o = read(OFFER_KEY);
    setName(n);
    setOffer(o);
    void load(n, o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  const rewrite = () => {
    if (used.current !== JSON.stringify([name, offer])) void load(name, offer);
  };

  const list = replies({ kind, listing, place, budget, name, offer }).map((r) => ({
    ...r,
    text: ai ? (r.id === "comment" ? ai.comment : r.id === "comment-closed" ? ai.closed : ai.message) : r.text,
  }));
  const wa = actions.find((a) => a.kind === "whatsapp");
  const call = actions.find((a) => a.kind === "call");
  const profile = actions.find((a) => a.kind === "profile");
  const hasPhone = !!(wa || call);
  const webPost = /^https?:\/\//i.test(postUrl);
  const xId = sourceName === "X" ? /status\/(\d+)/.exec(postUrl)?.[1] : undefined;

  const copy = async (id: Reply["id"], text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(""), 2500);
    } catch {
      setNote("Copy did not work on this phone. Press and hold the text to copy it.");
    }
  };

  const titleOf = (r: Reply) => {
    if (r.id !== "dm" && r.id !== "message") return r.title;
    return wa ? "WhatsApp message" : call ? "Text or WhatsApp message" : r.title;
  };
  const hintOf = (r: Reply) => ((r.id === "dm" || r.id === "message") && hasPhone ? "Their number is in the post." : r.hint);

  const extras = (r: Reply) => {
    if (r.id === "comment" || r.id === "comment-closed") {
      if (!xId && !webPost) return null;
      const href = xId ? `https://x.com/intent/post?in_reply_to=${xId}&text=${encodeURIComponent(r.text)}` : postUrl;
      return (
        <a className="lc-btn" href={href} target="_blank" rel="noopener noreferrer nofollow" onClick={() => copy(r.id, r.text)}>
          {xId ? "Comment on X" : "Copy and open post"}
          <span className="lc-sr"> (opens in a new tab)</span>
        </a>
      );
    }
    return (
      <>
        {wa ? (
          <ContactLink leadId={leadId} className="lc-btn wa" href={`${wa.href}?text=${encodeURIComponent(r.text)}`} newTab>
            Send on WhatsApp
            <span className="lc-sr"> (opens in a new tab)</span>
          </ContactLink>
        ) : null}
        {call ? (
          <>
            <ContactLink leadId={leadId} className="lc-btn" href={`${call.href.replace(/^tel:/, "sms:")}?&body=${encodeURIComponent(r.text)}`} newTab={false}>
              Send as text
            </ContactLink>
            <ContactLink leadId={leadId} className="lc-btn ghost" href={call.href} newTab={false}>
              Call
            </ContactLink>
          </>
        ) : null}
        {profile ? (
          <span style={{ display: "contents" }} onClick={() => copy(r.id, r.text)}>
            <ContactLink leadId={leadId} className="lc-btn ghost" href={profile.href} newTab>
              Copy and open profile
              <span className="lc-sr"> (opens in a new tab)</span>
            </ContactLink>
          </span>
        ) : null}
      </>
    );
  };

  return (
    <section className="ld-card" aria-labelledby="ld-msg">
      <h2 id="ld-msg" className="ld-h">Message to send</h2>
      <p className="ld-sub" role="status">
        {busy ? "Writing your message…" : listing ? "Read it, then send it to them." : "Comment on their post first, then send the private message."}
      </p>

      {busy
        ? null
        : list.map((r) => (
            <div className="ld-draft" key={r.id}>
              <div className="ld-draft-top">
                <strong>{titleOf(r)}</strong>
                <span>{hintOf(r)}</span>
              </div>
              <p className="ld-draft-text">{r.text}</p>
              <div className="ld-draft-actions">
                {extras(r)}
                <button type="button" className="lc-btn ghost" onClick={() => copy(r.id, r.text)}>
                  {copied === r.id ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          ))}

      {note ? <p className="ld-warn">{note}</p> : null}
      {busy ? null : (
        <button type="button" className="lc-btn ghost" onClick={() => load(name, offer, true)}>
          Try different wording
        </button>
      )}

      <details className="ld-optional">
        <summary>Add your name (optional)</summary>
        <p className="ld-sub">Used in your messages. Saved on this phone and sent to the AI that writes them.</p>
        <label className="ld-field">
          <span>Your name or business</span>
          <input
            value={name}
            maxLength={80}
            autoComplete="off"
            placeholder="For example: Ada from Bright Homes"
            onBlur={rewrite}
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
            onBlur={rewrite}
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
