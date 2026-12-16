"use client";

import { useState } from "react";
import { writeComment } from "@/app/dashboard/comment-action";

export default function AiComment({ leadId, offer }: { leadId: string; offer: string }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const r = await writeComment(leadId, offer);
      if (r.ok) setText(r.text);
      else setError(r.error);
    } catch {
      setError("Could not reach the server. Try again.");
    }
    setBusy(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Copy did not work. Press and hold the text to copy it.");
    }
  };

  return (
    <div className="ld-draft">
      <div className="ld-draft-top">
        <strong>AI comment</strong>
        <span>Written from their post, to get them to message you. Read it before you post.</span>
      </div>
      {text ? <p className="ld-draft-text" aria-live="polite">{text}</p> : null}
      {error ? <p className="ld-warn" role="alert">{error}</p> : null}
      <div className="ld-draft-actions">
        <button type="button" className="lc-btn" onClick={generate} disabled={busy}>
          {busy ? "Writing…" : text ? "Write another" : "Generate AI comment"}
        </button>
        {text ? (
          <button type="button" className="lc-btn ghost" onClick={copy}>
            {copied ? "Copied" : "Copy comment"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
