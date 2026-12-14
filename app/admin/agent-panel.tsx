'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { startAgentRunAction, checkAgentRunAction } from './agent-actions';

// Feature 084d2. The Firecrawl agent card on /admin. While a run is open the page looks at the server every 5 seconds.
type Props = { working: boolean; round: number; cap: number; startedAt: string | null; finishedAt: string | null; saved: number; unclear: number; credits: number; note: string | null };

const CHOICES = [100, 200, 300];
const ago = (iso: string | null) => {
  if (!iso) return '';
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};

export function AgentPanel(p: Props) {
  const router = useRouter();
  const [cap, setCap] = useState(100);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!p.working) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [p.working, router]);

  async function act(job: () => Promise<string>) {
    setBusy(true);
    setMsg(null);
    try { setMsg(await job()); } catch (e) { setMsg(`That did not work: ${e instanceof Error ? e.message : 'unknown error'}`); }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="adm-card">
      <h2>Firecrawl agent</h2>
      <p className={`adm-state ${p.working ? 'adm-running' : ''}`}>{p.working ? 'WORKING' : 'READY'}</p>
      {p.working ? (
        <p>Run {p.round} started {ago(p.startedAt)}, up to {p.cap} credits. Its leads are saved when it ends.</p>
      ) : p.round > 0 ? (
        <p>Last run {p.round} ended {ago(p.finishedAt)}: <strong>{p.saved}</strong> saved, {p.unclear} to check, {Math.round(p.credits)} credits.{p.note ? ` (${p.note})` : ''}</p>
      ) : (
        <p className="adm-muted">No agent run yet.</p>
      )}
      <div className="adm-row">
        {CHOICES.map((c) => (
          <button key={c} className={`adm-btn${cap === c ? ' adm-primary' : ''}`} onClick={() => setCap(c)} disabled={busy || p.working}>{c}</button>
        ))}
      </div>
      <div className="adm-row">
        <button className="adm-btn adm-primary" onClick={() => act(() => startAgentRunAction(cap))} disabled={busy || p.working}>{busy ? 'Please wait...' : `Run agent (up to ${cap} credits)`}</button>
        {p.working && <button className="adm-btn" onClick={() => act(checkAgentRunAction)} disabled={busy}>Check now</button>}
      </div>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
