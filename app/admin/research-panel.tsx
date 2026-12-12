'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { pauseAction, resumeAction, setAutoAction, startResearchAction, stopResearchAction } from './actions';

type Props = {
  auto: boolean;
  active: boolean;
  stalled: boolean;
  finishedAt: string | null;
  steps: number;
  credits: number;
  note: string | null;
  paused: boolean;
  pauseReason: string | null;
};

function firstLine(p: Props, paused: boolean): string {
  if (!p.active && paused) return `The engine is PAUSED. ${p.pauseReason ?? ''}`;
  if (p.active && paused) return `Research is PAUSED. ${p.steps} steps, ${p.credits} credits so far. ${p.pauseReason ?? ''}`;
  if (p.active && p.stalled) return `The last step stopped before it could hand on to the next. Restarting it now. ${p.steps} steps, ${p.credits} credits so far.`;
  if (p.active) return `Research is running on the server: ${p.steps} steps, ${p.credits} credits so far.`;
  if (p.finishedAt) return `Last research finished ${new Date(p.finishedAt).toUTCString()}: ${p.steps} steps, ${p.credits} credits. ${p.note ?? ''}`;
  return 'No research has run yet.';
}

export function ResearchPanel(p: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  // Flips the buttons the moment you tap, then the server value takes over again.
  const [local, setLocal] = useState<boolean | null>(null);
  useEffect(() => setLocal(null), [p.paused]);
  const paused = local ?? p.paused;
  const lastRestart = useRef(0);

  // While a research is open this page only WATCHES: it looks at the server every 5 seconds. The steps do not need this page.
  useEffect(() => {
    if (!p.active) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [p.active, router]);

  // Feature 053: a research that says RUNNING but has not moved for 2.5 minutes is restarted by this page, at most every 2 minutes.
  // This is the same thing Pause then Resume did by hand.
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

  async function start() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await startResearchAction();
      setMsg(
        r.kicked
          ? 'Started. The server is doing the work now, so you can lock your phone.'
          : 'Started, but the first step could not be triggered. The 30 minute heartbeat will pick it up.',
      );
    } catch (e) {
      setMsg(`Could not start: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
    router.refresh();
  }

  async function pause() {
    setBusy(true);
    setLocal(true);
    try {
      await pauseAction();
      setMsg('Research paused. Nothing more runs until you press Resume research.');
    } catch (e) {
      setLocal(null);
      setMsg(`Could not pause: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
    router.refresh();
  }

  async function resume() {
    setBusy(true);
    setLocal(false);
    try {
      await resumeAction();
      const r = await startResearchAction();
      setMsg(r.kicked ? 'Resumed. The server is working again.' : 'Resumed. The first step could not be triggered; the 30 minute heartbeat will pick it up.');
    } catch (e) {
      setLocal(null);
      setMsg(`Could not resume: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
    router.refresh();
  }

  async function resumeEngine() {
    setBusy(true);
    setLocal(false);
    try {
      await resumeAction();
      setMsg('Engine resumed. Press Run research now to start.');
    } catch (e) {
      setLocal(null);
      setMsg(`Could not resume: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
    router.refresh();
  }

  async function end() {
    setBusy(true);
    try {
      await stopResearchAction();
      setMsg('Research ended by you.');
    } catch (e) {
      setMsg(`Could not end it: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
    router.refresh();
  }

  async function toggleMode() {
    setBusy(true);
    try {
      await setAutoAction(!p.auto);
    } catch (e) {
      setMsg(`Could not switch mode: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
    router.refresh();
  }

  const stalled = p.active && p.stalled && !paused;

  return (
    <>
      <div className="adm-card">
        <p><strong>Mode: {p.auto ? 'Automatic' : 'Manual'}</strong></p>
        <p className="adm-muted">
          {p.auto
            ? 'One research starts by itself every 24 hours, and you can still press the button.'
            : 'Nothing starts by itself. A research starts only when you press the button.'}
        </p>
        <button className="adm-btn" onClick={toggleMode} disabled={busy}>
          {p.auto ? 'Switch to Manual' : 'Switch to Automatic'}
        </button>
      </div>

      <div className="adm-card">
        <p className={`adm-state ${paused || stalled ? 'adm-paused' : p.active ? 'adm-running' : ''}`}>
          {paused ? 'PAUSED' : stalled ? 'RESTARTING' : p.active ? 'RUNNING' : 'IDLE'}
        </p>
        <p>{firstLine(p, paused)}</p>
        {msg && <p className="adm-muted">{msg}</p>}
        <div className="adm-row">
          {!p.active && !paused && (
            <button className="adm-btn adm-primary" onClick={start} disabled={busy}>Run research now</button>
          )}
          {!p.active && paused && (
            <button className="adm-btn adm-primary" onClick={resumeEngine} disabled={busy}>Resume engine</button>
          )}
          {p.active && !paused && (
            <button className="adm-btn adm-primary" onClick={pause} disabled={busy}>Pause research</button>
          )}
          {p.active && paused && (
            <button className="adm-btn adm-primary" onClick={resume} disabled={busy}>Resume research</button>
          )}
          {p.active && (
            <button className="adm-btn adm-danger" onClick={end} disabled={busy}>End this research</button>
          )}
        </div>
        <p className="adm-muted">
          A research works through Market Square and X searches until today's credits are used up or there is nothing new, then stops.
          It runs on the server, so you can lock your phone or close this page. Open this page again any time to see progress.
        </p>
      </div>
    </>
  );
}
