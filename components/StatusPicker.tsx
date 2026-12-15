"use client";

import { useEffect, useState, useTransition } from "react";
import { setLeadStatus } from "@/app/dashboard/lead-actions";
import { STATUSES, STATUS_LABEL, type Status } from "@/lib/lead-view";

// Where a saved lead stands: Saved, Contacted, Won or Lost.
export default function StatusPicker({ leadId, status }: { leadId: string; status: Status }) {
  const [cur, setCur] = useState<Status>(status);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => setCur(status), [status]);

  const pick = (next: Status) => {
    if (pending || next === cur) return;
    const before = cur;
    setCur(next);
    setFailed(false);
    start(async () => {
      try {
        const r = await setLeadStatus(leadId, next);
        if (!r.ok) {
          setCur(before);
          setFailed(true);
        }
      } catch {
        setCur(before);
        setFailed(true);
      }
    });
  };

  return (
    <div className="lc-status">
      <div role="group" aria-label="Lead status" className="lc-status-row">
        {STATUSES.map((s) => (
          <button key={s} type="button" aria-pressed={cur === s} className={`lc-pill ${s}`} onClick={() => pick(s)}>
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      {failed ? <p role="alert" className="lc-save-err" style={{ position: "static" }}>Could not update. Try again.</p> : null}
    </div>
  );
}
