"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { hideLead, unhideLead } from "@/app/dashboard/lead-actions";

// Feature 100: "Not relevant". The card disappears at once and a toast with Undo shows for a few seconds.
// The toast is drawn on the page body so the card's own animation cannot trap it.
export default function HideButton({ leadId }: { leadId: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [toast, setToast] = useState<"" | "hidden" | "error">("");

  const card = () => ref.current?.closest("article") as HTMLElement | null;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), toast === "hidden" ? 7000 : 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const hide = async () => {
    const c = card();
    if (c) c.style.display = "none";
    setToast("hidden");
    try {
      const r = await hideLead(leadId);
      if (!r.ok) {
        if (c) c.style.display = "";
        setToast("error");
      }
    } catch {
      if (c) c.style.display = "";
      setToast("error");
    }
  };

  const undo = async () => {
    const c = card();
    if (c) c.style.display = "";
    setToast("");
    try {
      await unhideLead(leadId);
    } catch {}
  };

  return (
    <>
      <button ref={ref} type="button" className="lc-btn ghost lc-hide" onClick={hide}>
        Not relevant
      </button>
      {toast && typeof document !== "undefined"
        ? createPortal(
            <div className="lc-toast" role="status">
              {toast === "hidden" ? (
                <>
                  <span>Lead hidden.</span>
                  <button type="button" onClick={undo}>Undo</button>
                </>
              ) : (
                <span>Could not hide it. Try again.</span>
              )}
            </div>,
            document.body
          )
        : null}
    </>
  );
}
