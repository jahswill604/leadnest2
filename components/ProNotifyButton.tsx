"use client";

import { useState } from "react";
import { setProInterest } from "@/app/dashboard/settings/pro-actions";

// Feature 099a: "Notify me when Pro opens". Saves interest only; there is no payment yet.
export default function ProNotifyButton({ initialOn }: { initialOn: boolean }) {
  const [on, setOn] = useState(initialOn);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const tap = async () => {
    if (busy) return;
    const want = !on;
    setBusy(true);
    setError("");
    setOn(want);
    try {
      const r = await setProInterest(want);
      if (!r.ok) {
        setOn(!want);
        setError(r.error);
      }
    } catch {
      setOn(!want);
      setError("Could not save. Please try again.");
    }
    setBusy(false);
  };

  return (
    <div>
      <button type="button" className={`btn btn-lg${on ? " btn-outline" : ""}`} onClick={tap} disabled={busy}>
        {on ? "You are on the list" : "Notify me when Pro opens"}
      </button>
      {on ? (
        <p className="muted" style={{ margin: "10px 0 0" }}>We will tell you before Pro starts. Tap again to undo.</p>
      ) : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </div>
  );
}
