'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { pauseAction, resumeAction, setAutoAction } from '../actions';

type Props = { auto: boolean; paused: boolean; pauseReason: string | null };

export function EngineSwitches({ auto, paused, pauseReason }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function run(job: () => Promise<void>, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      await job();
      setMsg(ok);
    } catch (e) {
      setMsg(`Could not do that: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <>
      <div className="adm-card">
        <p><strong>Research mode: {auto ? 'Automatic' : 'Manual'}</strong></p>
        <p className="adm-muted">{auto ? 'One research starts by itself every 24 hours.' : 'Nothing starts by itself. You press Run research now on the Engine page.'}</p>
        <button className="adm-btn" disabled={busy} onClick={() => run(() => setAutoAction(!auto), auto ? 'Switched to Manual.' : 'Switched to Automatic.')}>
          {auto ? 'Switch to Manual' : 'Switch to Automatic'}
        </button>
      </div>
      <div className="adm-card">
        <p><strong>Engine: {paused ? 'Paused' : 'Ready'}</strong></p>
        {paused && pauseReason && <p className="adm-muted">{pauseReason}</p>}
        {paused ? (
          <button className="adm-btn adm-primary" disabled={busy} onClick={() => run(resumeAction, 'Engine resumed.')}>Resume engine</button>
        ) : (
          <button className="adm-btn" disabled={busy} onClick={() => run(pauseAction, 'Engine paused.')}>Pause engine</button>
        )}
      </div>
      {msg && <p role="status" className="adm-muted">{msg}</p>}
    </>
  );
}
