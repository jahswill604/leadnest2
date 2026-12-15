"use client";

import { useEffect, useState, useTransition } from "react";
import Icon from "./Icon";
import { setSaved } from "@/app/dashboard/lead-actions";

// Bookmark button on a lead card. Updates at once, and goes back with a short message if the save fails.
export default function SaveButton({ leadId, saved }: { leadId: string; saved: boolean }) {
  const [on, setOn] = useState(saved);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => setOn(saved), [saved]);

  const click = () => {
    if (pending) return;
    const next = !on;
    setOn(next);
    setFailed(false);
    start(async () => {
      try {
        const r = await setSaved(leadId, next);
        if (!r.ok) {
          setOn(!next);
          setFailed(true);
        }
      } catch {
        setOn(!next);
        setFailed(true);
      }
    });
  };

  return (
    <div className="lc-save-wrap">
      <button
        type="button"
        className="lc-save"
        aria-pressed={on}
        aria-label={on ? "Remove from saved leads" : "Save this lead"}
        onClick={click}
      >
        <Icon name="bookmark" size={20} filled={on} />
      </button>
      {failed ? <span role="alert" className="lc-save-err">Not saved. Try again.</span> : null}
    </div>
  );
}
