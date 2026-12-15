"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { hideLead, unhideLead } from "@/app/dashboard/lead-actions";
import "./lead-detail-103.css";

// Feature 103: "Not relevant" now lives behind a three-dot menu (card header and lead detail page), not as a button on the card.
// Card: the card disappears at once and a toast with Undo shows. Detail page (`detail`): nothing disappears; the toast offers Undo and
// Back to leads, and for a lead that is already hidden the menu item reads "Show this lead again".
// The toast is drawn on the page body so the card's own animation cannot trap it.
export default function HideButton({
  leadId,
  detail = false,
  initiallyHidden = false,
}: {
  leadId: string;
  detail?: boolean;
  initiallyHidden?: boolean;
}) {
  const wrap = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(initiallyHidden);
  const [toast, setToast] = useState<"" | "hidden" | "error">("");

  const card = () => (detail ? null : (wrap.current?.closest("article") as HTMLElement | null));

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), toast === "hidden" ? 7000 : 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Close the menu on a tap outside it or on Escape.
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("touchstart", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("touchstart", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const hide = async () => {
    setOpen(false);
    const c = card();
    if (c) c.style.display = "none";
    setHidden(true);
    setToast("hidden");
    const back = () => {
      if (c) c.style.display = "";
      setHidden(false);
      setToast("error");
    };
    try {
      const r = await hideLead(leadId);
      if (!r.ok) back();
    } catch {
      back();
    }
  };

  const undo = async () => {
    const c = card();
    if (c) c.style.display = "";
    setHidden(false);
    setToast("");
    try {
      await unhideLead(leadId);
    } catch {}
  };

  // Detail page only: bring back a lead that was hidden earlier.
  const show = async () => {
    setOpen(false);
    setHidden(false);
    try {
      const r = await unhideLead(leadId);
      if (!r.ok) setHidden(true);
    } catch {
      setHidden(true);
    }
  };

  const label = detail && hidden ? "Show this lead again" : "Not relevant, hide this lead";

  return (
    <>
      <span className="lc-menu" ref={wrap}>
        <button
          type="button"
          className="lc-dots"
          aria-label="More actions"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="5" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="12" cy="19" r="2" />
          </svg>
        </button>
        {open ? (
          <div className="lc-menu-list" role="menu">
            <button type="button" role="menuitem" className="lc-menu-item" onClick={detail && hidden ? show : hide}>
              {label}
            </button>
          </div>
        ) : null}
      </span>
      {toast && typeof document !== "undefined"
        ? createPortal(
            <div className="lc-toast" role="status">
              {toast === "hidden" ? (
                <>
                  <span>Lead hidden.</span>
                  <button type="button" onClick={undo}>Undo</button>
                  {detail ? <Link href="/dashboard">Back to leads</Link> : null}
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
