'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { scanListedAction } from './scan-actions';

export function ScanButton({ left }: { left: number }) {
  const router = useRouter();
  const stop = useRef(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function run() {
    stop.current = false;
    setBusy(true);
    let checked = 0;
    let flagged = 0;
    try {
      for (;;) {
        const r = await scanListedAction();
        checked += r.checked;
        flagged += r.flagged;
        if (r.error) { setNote(`Stopped: ${r.error} Checked ${checked}, moved ${flagged}.`); break; }
        if (r.left === 0 && r.wait === 0) { setNote(`Done. Checked ${checked}, moved ${flagged} to unclear.`); break; }
        if (stop.current) { setNote(`Stopped. Checked ${checked}, moved ${flagged}.`); break; }
        setNote(`Checked ${checked}, moved ${flagged}. ${r.left} left${r.wait ? ' (waiting for Groq limit)' : ''}...`);
        if (r.wait) await new Promise((ok) => setTimeout(ok, r.wait * 1000));
      }
    } catch {
      setNote(`Connection lost. Checked ${checked}, moved ${flagged}. Tap again to continue.`);
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="adm-card">
      <p><strong>{left}</strong> listed posts not yet checked by AI. The AI checks clear intent, category fit and city fit. Doubtful ones move to this list with the reason.</p>
      <div className="adm-row">
        <button className="adm-btn adm-primary" onClick={run} disabled={busy || left === 0}>{busy ? 'Scanning...' : 'Scan listed leads with AI'}</button>
        {busy && <button className="adm-btn adm-link" onClick={() => { stop.current = true; }}>Stop</button>}
      </div>
      {note && <p className="adm-muted">{note}</p>}
    </div>
  );
}
