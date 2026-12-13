'use client';

import { useState } from 'react';
import { searchSourceAction, type SourceResult } from './everywhere-actions';

const SOURCES = ['X', 'TikTok', 'Instagram', 'Reddit', 'Facebook', 'Forums and Q&A', 'Other websites'];

export function Everywhere() {
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState<(SourceResult & { source: string })[]>([]);

  async function run() {
    setDone([]);
    for (const source of SOURCES) {
      setBusy(source);
      const r = await searchSourceAction(source, ask).catch(() => ({ ok: false, message: 'Did not finish.', rows: [] }));
      setDone((d) => [...d, { source, ...r }]);
    }
    setBusy('');
  }

  return (
    <section className="container">
      <h2>Search everywhere</h2>
      <p>7 sources, past week. View only: nothing is saved. Each source costs credits.</p>
      <p>
        <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="need a plumber" />{' '}
        <button disabled={!!busy || !ask.trim()} onClick={run}>Search everywhere</button>
      </p>
      {busy && <p role="status">Searching {busy}…</p>}
      {done.map((d) => (
        <div key={d.source}>
          <h3>{d.source}</h3>
          <p>{d.message}</p>
          {d.rows.map((r) => (
            <p key={r.url}><strong>{r.verdict}</strong><br />{r.text} <a href={r.url}>Open</a></p>
          ))}
        </div>
      ))}
    </section>
  );
}
