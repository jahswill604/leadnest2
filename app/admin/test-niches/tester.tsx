'use client';

import { useState } from 'react';
import { testNicheAction, saveNicheAction, type TestResult } from './actions';

// The niche names match NICHES in lib/site.ts.
const APP: [string, string][] = [
  ['Real estate', 'need an apartment'], ['Cars', 'need a driver'], ['Phones and electronics', 'need a phone'],
  ['Fashion', 'need a tailor'], ['Home services', 'need a plumber'], ['Events', 'need a photographer'],
  ['Food and catering', 'need a caterer'], ['Business services', 'need a printer'],
];

type Done = { niche: string; ask: string; result: TestResult; saved?: string };

export function Tester() {
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState<Done[]>([]);

  async function run(list: [string, string][]) {
    for (const [niche, a] of list) {
      setBusy(niche);
      const result = await testNicheAction(a).catch(() => ({ ok: false, message: 'The search did not finish.', rows: [] }));
      setDone((d) => [{ niche, ask: a, result }, ...d]);
      if (!result.ok) break;
    }
    setBusy('');
  }

  async function save(i: number) {
    const saved = await saveNicheAction(done[i].ask, done[i].niche);
    setDone((d) => d.map((x, j) => (j === i ? { ...x, saved } : x)));
  }

  return (
    <main className="container">
      <h1>Test niches (X only)</h1>
      <p>Each search adds "Port Harcourt" and usually costs about 5 credits.</p>
      <p><button disabled={!!busy} onClick={() => run(APP)}>Test all 8 app niches (8 searches)</button></p>
      <p>{APP.map((n) => <button key={n[0]} disabled={!!busy} onClick={() => run([n])}>{n[0]}</button>)}</p>
      <p>
        <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="need a dentist" />{' '}
        <button disabled={!!busy || !ask.trim()} onClick={() => run([['Other', ask]])}>Test my words</button>
      </p>
      {busy && <p role="status">Searching: {busy}…</p>}
      {done.map((d, i) => (
        <section key={done.length - i}>
          <h2>{d.niche}: {d.ask}</h2>
          <p>{d.result.message}</p>
          {d.result.rows.map((r) => (
            <p key={r.url}><strong>{r.verdict}</strong> {r.why}<br />{r.text} <a href={r.url}>Open</a></p>
          ))}
          {d.result.ok && <p><button onClick={() => save(i)}>Save this search</button> {d.saved}</p>}
        </section>
      ))}
    </main>
  );
}
