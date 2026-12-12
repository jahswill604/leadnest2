'use client';

import { useEffect, useState } from 'react';
import { activityAction } from './actions';

type Data = Awaited<ReturnType<typeof activityAction>>;
type Line = Data['lines'][number];
const LABEL: Record<string, string> = { websites: 'Searching Market Square', x: 'Searching X', research: 'Research' };
const isError = (m: string) => /ERROR|FAILED|PAUSED/.test(m);

// Neighbouring lines from the same source become one collapsible step, oldest first.
function toSteps(lines: Line[]) {
  const steps: { source: string; lines: Line[] }[] = [];
  for (const l of [...lines].reverse()) {
    const last = steps[steps.length - 1];
    if (last && last.source === l.source) last.lines.push(l);
    else steps.push({ source: l.source, lines: [l] });
  }
  return steps;
}

export function LiveLog({ active }: { active: boolean }) {
  const [d, setD] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let stop = false;
    let busy = false;
    async function load() {
      if (busy || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        const r = await activityAction();
        if (!stop) { setD(r); setFailed(false); }
      } catch (e) {
        console.error('live activity refresh failed', e);
        if (!stop) setFailed(true);
      } finally {
        busy = false;
      }
    }
    load();
    const t = setInterval(load, 2500);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const p = d?.p;
  const steps = toSteps(d?.lines ?? []);

  return (
    <section className="adm-card adm-live">
      <p className="adm-live-head">
        <span className={active ? 'adm-dot adm-dot-on' : 'adm-dot'} />
        <strong>{active ? 'Research in progress' : 'Live activity'}</strong>
      </p>
      {p && (
        <div className="adm-stats">
          <span><b>{p.leads}</b>Leads</span>
          <span><b>{p.spentWebsites}</b>Market Square credits today</span>
          <span><b>{p.spentX}</b>X credits today</span>
        </div>
      )}
      {failed && <p className="adm-error">Could not refresh. Trying again. Check your connection.</p>}
      {!d && !failed && <p className="adm-muted">Loading...</p>}
      {d && steps.length === 0 && <p className="adm-muted">Press Run research now and the steps will appear here.</p>}
      {steps.map((s, i) => {
        const key = String(s.lines[0].id);
        const last = i === steps.length - 1;
        const shown = open[key] ?? last;
        const errors = s.lines.filter((l) => isError(l.message)).length;
        return (
          <div className="adm-step" key={key}>
            <button type="button" className="adm-step-head" aria-expanded={shown} onClick={() => setOpen({ ...open, [key]: !shown })}>
              <span className={active && last ? 'adm-spin' : errors ? 'adm-dot adm-dot-bad' : 'adm-dot adm-dot-done'} />
              <span className={active && last ? 'adm-shimmer' : ''}>{LABEL[s.source] ?? s.source}</span>
              <span className="adm-count">{errors ? `${errors} error, ` : ''}{s.lines.length} lines {shown ? '\u25B4' : '\u25BE'}</span>
            </button>
            {shown && (
              <ol className="adm-lines">
                {s.lines.map((l) => (
                  <li key={l.id} className={isError(l.message) ? 'adm-error' : l.message.startsWith('SAVED') ? 'adm-good' : ''}>
                    <time>{new Date(l.at).toLocaleTimeString()}</time> {l.message}
                  </li>
                ))}
              </ol>
            )}
          </div>
        );
      })}
    </section>
  );
}
