'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { cycleStepAction, setWeeklyAction, startBatchAction } from './cycle-actions';

type Stats = { winners: number; trials: number; retired: number; legacy: number; generated: { winners: number; trials: number; retired: number } };
type Props = { stats: Stats; enabled: boolean; running: boolean; left: number; lastRun: string | null; note: string | null };

export function CyclePanel({ stats, enabled, running, left, lastRun, note }: Props) {
  const router = useRouter();
  const stop = useRef(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(note ?? '');
  const g = stats.generated;
  const made = g.winners + g.trials + g.retired;

  async function loop(startFresh: boolean) {
    stop.current = false;
    setBusy(true);
    try {
      if (startFresh && !(await startBatchAction())) setMsg('A cycle is already running. Continuing it.');
      for (;;) {
        const r = await cycleStepAction();
        if (r.error) { setMsg(`Stopped: ${r.error}`); break; }
        setMsg(r.note + (r.state === 'running' ? ` ${r.left} niches left, ${r.added} added so far.` : ''));
        if (r.state !== 'running') break;
        if (stop.current) { setMsg(`Paused. ${r.left} niches left, ${r.added} added. Tap again to continue.`); break; }
        if (r.wait) await new Promise((ok) => setTimeout(ok, r.wait * 1000));
      }
    } catch {
      setMsg('Connection lost. Tap again to continue.');
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="adm-card">
      <p><strong>X queries:</strong> {stats.winners} winners, {stats.trials} in trial, {stats.retired} retired, {stats.legacy} dormant.</p>
      <p className="adm-muted">New queries from the cycle so far: {made}. Winners {g.winners}, still in trial {g.trials}, retired {g.retired}. A query gets 3 tries: one that finds a lead becomes a winner, one that finds nothing is retired and kept so it is never written again. About 80% of X searches go to winners, 20% to new queries.</p>
      <div className="adm-row">
        <button className="adm-btn adm-primary" disabled={busy} onClick={() => loop(!running)}>{running ? 'Continue the cycle' : 'Create start-up batch (30 per niche)'}</button>
        {busy && <button className="adm-btn adm-link" onClick={() => { stop.current = true; }}>Stop</button>}
      </div>
      {running && !busy && <p className="adm-muted">A cycle is open: {left} niches left. It also advances by itself every 30 minutes.</p>}
      {msg && <p className="adm-muted">{msg}</p>}
      <p>
        <strong>Weekly cycle:</strong> {enabled ? 'ON (about 20 new queries per niche every 7 days)' : 'OFF'}. Last finished: {lastRun ? new Date(lastRun).toLocaleString() : 'never'}.
      </p>
      <form action={setWeeklyAction.bind(null, !enabled)}>
        <button className="adm-btn" disabled={busy}>{enabled ? 'Switch weekly cycle off' : 'Switch weekly cycle on'}</button>
      </form>
    </div>
  );
}
