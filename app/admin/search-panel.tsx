'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { runSearchAction, setSearchAction } from './search-actions';

type Props = {
  on: boolean;
  paused: boolean;
  pot: number;
  spentToday: number;
  cap: number;
  pausedUntil: string | null;
  why: string | null;
  real: number;
  unclear: number;
};

const lagos = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' });

export function SearchPanel(p: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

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
      <p><strong>Search engine: {p.on ? 'ON' : 'OFF'}</strong></p>
      <p>Spent today: {p.spentToday} credits. Left in the pot: {Math.floor(p.pot)} (daily cap {p.cap}).</p>
      <p>Found so far: {p.real} real, {p.unclear} unclear.</p>
      {p.pausedUntil && <p className="adm-muted">Resting until {lagos(p.pausedUntil)} (Port Harcourt time). {p.why}</p>}
      {p.paused && <p className="adm-muted">The whole engine is paused, so no search will run. Resume it in the Research box.</p>}
      {busy && <p className="adm-muted">Working. This can take up to a minute.</p>}
      {msg && <p className="adm-muted">{msg}</p>}
      <div className="adm-row">
        <button className="adm-btn adm-primary" onClick={() => act(runSearchAction)} disabled={busy || p.paused}>Run search now</button>
        <button className="adm-btn" onClick={() => act(() => setSearchAction(!p.on))} disabled={busy}>{p.on ? 'Switch OFF' : 'Switch ON'}</button>
      </div>
      <p className="adm-muted">ON: the search also runs by itself on each 30 minute heartbeat. The button works either way and ends a rest early.</p>
    </div>
  );
}
