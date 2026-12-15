"use client";

import { useState } from "react";
import { markContacted } from "@/app/dashboard/lead-actions";
import "./lead-detail-103b.css";

// Feature 103b: for replies sent outside the page (a comment, a DM). Call, WhatsApp and Show profile already mark a lead Contacted.
// Note: markContacted also puts the lead in Saved (existing behaviour of feature 100).
export default function MarkContacted({ leadId, done = false }: { leadId: string; done?: boolean }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">(done ? "done" : "idle");

  const tap = async () => {
    if (state === "busy" || state === "done") return;
    setState("busy");
    try {
      const r = await markContacted(leadId);
      setState(r.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  };

  return (
    <div className="ld-contacted">
      <button type="button" className="lc-btn ghost" onClick={tap} disabled={state === "busy" || state === "done"}>
        {state === "done" ? "Marked as contacted" : state === "busy" ? "Saving..." : "I contacted them"}
      </button>
      {state === "error" ? <p className="ld-warn" role="alert">Could not save. Try again.</p> : null}
    </div>
  );
}
