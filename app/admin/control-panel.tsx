'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { startResearchAction } from './actions';
import { findLeadsAction, setAutomaticAction, stopEverythingAction } from './control-actions';

type Props = { paused: boolean; active: boolean; stalled: boolean; auto: boolean };

export function ControlPanel(p: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const lastRestart = useRef(0);
  const working = p.active && !p.paused;

  // While work is running the page only watches: it looks at the server every 5 seconds.
  useEffect(() => {
    if (!working) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [working, router]);

  // Feature 053: work that has not moved for a while is restarted by this page, at most every 2 minutes.
  useEffect(() => {
    if (!p.stalled) return;
    const restart = () => {
      if (Date.now() - lastRestart.current < 120_000) return;
      lastRestart.current = Date.now();
      startResearchAction().then(() => router.refresh()).catch((e) => console.error('auto restart failed', e));
    };
    restart();
    const t = setInterval(restart, 20_000);
    return () => clearInterval(t);
  }, [p.stalled, router]);

  async function act(job: () => Promise<string | void>) {
    setBusy(true);
    setMsg(null);
    try {
      setMsg((await job()) ?? null);
    } catch (e) {
      setMsg(`That did not work: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="adm-card">
      <h2>Search engine</h2>
      <p className={`adm-state ${p.paused ? 'adm-paused' : working ? 'adm-running' : ''}`}>{p.paused ? 'STOPPED' : working ? 'WORKING' : 'READY'}</p>
      <div className="adm-row">
        <button className="adm-btn adm-primary" onClick={() => act(findLeadsAction)} disabled={busy}>{busy ? 'Please wait...' : 'Find leads now'}</button>
        {!p.paused && <button className="adm-btn adm-danger" onClick={() => act(stopEverythingAction)} disabled={busy}>Stop</button>}
      </div>
      {msg && <p role="status">{msg}</p>}
      <div className="adm-row">
        <button className="adm-btn" onClick={() => act(() => setAutomaticAction(!p.auto))} disabled={busy}>Automatic: {p.auto ? 'ON' : 'OFF'}</button>
      </div>
      <p className="adm-muted">{p.auto ? 'It also searches by itself unless you press Stop.' : 'It only searches when you press Find leads now.'}</p>
    </div>
  );
}
