'use client';

import { useState } from 'react';
import { searchSourceAction, type SourceResult } from './everywhere-actions';

const SOURCES = ['X', 'TikTok', 'Instagram', 'Reddit', 'Facebook', 'Forums and Q&A', 'Other websites'];
type Done = SourceResult & { source: string };

export function Everywhere() {
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState<Done[]>([]);

  async function one(source: string) {
    setBusy(source);
    const r = await searchSourceAction(source, ask).catch(() => ({ ok: false, message: 'Did not finish.', rows: [] }));
    setDone((d) => (d.some((x) => x.source === source) ? d.map((x) => (x.source === source ? { source, ...r } : x)) : [...d, { source, ...r }]));
  }

  async function run(list: string[]) {
    for (const source of list) await one(source);
    setBusy('');
  }

  return (
    <section className="container">
      <h2>Search everywhere</h2>
      <p>7 sources, last 7 days. Nothing is saved. Posts with no date are opened to read the real date (1 credit each, up to 8 per source). Keep this screen open.</p>
      <p>
        <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="for example: need a 2 bedroom flat" />{' '}
        <button disabled={!!busy || !ask.trim()} onClick={() => { setDone([]); run(SOURCES); }}>Search everywhere</button>
      </p>
      {busy && <p role="status">Searching {busy}…</p>}
      {done.map((d) => (
        <div key={d.source}>
          <h3>{d.source}</h3>
          <p>{d.message} {!d.ok && <button disabled={!!busy} onClick={() => run([d.source])}>Retry</button>}</p>
          {d.rows.map((r) => (
            <p key={r.url}><strong>{r.verdict}</strong><br />{r.text} <a href={r.url}>Open</a></p>
          ))}
        </div>
      ))}
    </section>
  );
}
