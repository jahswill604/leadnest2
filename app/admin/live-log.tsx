'use client';

import { useEffect, useState } from 'react';
import { activityAction } from './actions';

type Data = Awaited<ReturnType<typeof activityAction>>;
const LABEL: Record<string, string> = { websites: 'Market Square', x: 'X', research: 'Research' };

// Feature 039: a live diary of what the engine is doing. It only watches; it refreshes every 4 seconds while the page is open.
export function LiveLog({ active }: { active: boolean }) {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    async function load() {
      try {
        const r = await activityAction();
        if (!stop) { setD(r); setErr(null); }
      } catch (e) {
        if (!stop) setErr(e instanceof Error ? e.message : 'could not load');
      }
    }
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 4000);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const p = d?.p;
  const newest = d?.lines[0] ? new Date(d.lines[0].at).getTime() : null;
  const idleSec = newest && d ? Math.max(0, Math.round((new Date(d.now).getTime() - newest) / 1000)) : null;
  const stuck = active && idleSec !== null && idleSec > 180;

  return (
    <div className="adm-card">
      <p><strong>Live activity</strong> {active ? '(research is running)' : '(no research running)'}</p>
      {p && (
        <p className="adm-muted">
          X searches done in the last 20 hours: {p.queriesDone} of {p.queriesTotal} planned. Leads stored: {p.leads}. Pages and posts rejected so far: {p.rejected}.
          Credits today: Market Square {p.spentWebsites}, X {p.spentX}, allowance {p.allowance}.
        </p>
      )}
      {idleSec !== null && <p className="adm-muted">Last activity {idleSec < 90 ? `${idleSec} seconds` : `${Math.round(idleSec / 60)} minutes`} ago.</p>}
      {stuck && <p style={{ color: '#c2410c' }}>Nothing has happened for over 3 minutes. Tap Continue research.</p>}
      {err && <p style={{ color: '#c2410c' }}>Could not refresh: {err}</p>}
      {!d && !err && <p className="adm-muted">Loading...</p>}
      {d && d.lines.length === 0 && <p className="adm-muted">Nothing yet. Press Run research now and lines will appear here.</p>}
      <div style={{ maxHeight: 360, overflowY: 'auto', fontSize: '0.85rem', lineHeight: 1.45 }}>
        {d?.lines.map((l) => (
          <p key={l.id} style={{ margin: '0 0 6px', wordBreak: 'break-word' }}>
            <span className="adm-muted">{new Date(l.at).toLocaleTimeString()} </span>
            <strong>{LABEL[l.source] ?? l.source}:</strong> {l.message}
          </p>
        ))}
      </div>
    </div>
  );
}
