'use client';

import { useRef, useState } from 'react';
import { startDeepAction, pollDeepAction, screenDeepAction } from './deep-actions';
import type { Found } from './everywhere-actions';
import type { AgentItem, AgentStatus } from '@/lib/engine/agent';
import { PRESS_CAP, MAX_ROUNDS, MIN_CAP } from '@/lib/engine/agent-limits';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const POLL_MS = 10_000;
const ROUND_TIMEOUT_MS = 20 * 60_000;

export function Deep() {
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [rows, setRows] = useState<Found[]>([]);
  const [more, setMore] = useState(false);
  const seen = useRef<Set<string>>(new Set());
  const say = (m: string) => setLog((l) => [...l, m]);

  async function press(fresh: boolean) {
    setBusy(true);
    setMore(false);
    if (fresh) { seen.current = new Set(); setRows([]); setLog([]); }
    let used = 0;
    let why = '';
    for (let round = 1; round <= MAX_ROUNDS; round++) {
      const s = await startDeepAction(ask, [...seen.current], PRESS_CAP - used).catch(() => ({ ok: false as const, message: 'Could not start the agent.' }));
      if (!s.ok) { say(s.message); why = 'error'; break; }
      say(`Round ${round}: agent started with up to ${s.cap} credits. It takes a few minutes. Keep this screen open.`);
      let st: AgentStatus | null = null;
      let misses = 0;
      const began = Date.now();
      while (Date.now() - began < ROUND_TIMEOUT_MS) {
        await sleep(POLL_MS);
        try {
          const r = await pollDeepAction(s.jobId);
          misses = 0;
          if (r.state !== 'working') { st = r; break; }
        } catch {
          misses += 1;
          if (misses >= 6) break;
        }
      }
      if (!st) { say(`Round ${round}: lost track of the agent job. Press Agent search again; the credits it used show on your Firecrawl dashboard.`); why = 'error'; break; }
      used += st.credits;
      const secs = Math.round((Date.now() - began) / 1000);
      say(`Round ${round}: ${st.state === 'failed' ? `failed (${st.error})` : st.state === 'stopped' ? 'stopped at its credit cap' : 'finished'} after ${secs} seconds. ${st.items.length} found, ${st.credits} credits.`);
      if (st.note) say(`Round ${round}: ${st.note}`);
      const fresh_: AgentItem[] = [];
      for (const it of st.items) if (!seen.current.has(it.url)) { seen.current.add(it.url); fresh_.push(it); }
      let dup = 0, old = 0, hidden = 0, unknown = 0, shown = 0;
      for (let i = 0; i < fresh_.length; i += 6) {
        const r = await screenDeepAction(fresh_.slice(i, i + 6)).catch(() => null);
        if (!r) { say('A batch could not be checked.'); continue; }
        dup += r.dup; old += r.old; hidden += r.hidden; unknown += r.unknown; shown += r.rows.length;
        setRows((x) => [...x, ...r.rows]);
      }
      say(`Round ${round}: ${fresh_.length} new, ${shown} to check. Left out: ${hidden} not requests, ${old} older than 7 days, ${dup} already saved.${unknown ? ` ${unknown} with no date found.` : ''}`);
      if (st.state === 'failed') { why = 'error'; break; }
      if (fresh_.length === 0) { why = 'nothing new'; break; }
      if (st.state === 'stopped') { why = 'cap'; break; }
      if (PRESS_CAP - used < MIN_CAP) { why = 'press cap'; break; }
      if (round === MAX_ROUNDS) why = 'rounds';
    }
    const end: Record<string, string> = {
      'nothing new': 'Done: the last round found nothing new.',
      cap: 'Stopped: the agent hit its credit cap while still finding things. Press Continue to carry on.',
      'press cap': `Stopped: this press used about ${used} credits. Press Continue to spend more.`,
      rounds: `Stopped after ${MAX_ROUNDS} rounds. Press Continue if you want more.`,
      error: 'Stopped because of the problem above.',
    };
    say(`${end[why] ?? 'Done.'} About ${used} credits used.`);
    setMore(why === 'cap' || why === 'press cap' || why === 'rounds');
    setBusy(false);
  }

  return (
    <section className="container">
      <h2>Agent search</h2>
      <p>An AI agent searches many sites in rounds, up to {MAX_ROUNDS} rounds and {PRESS_CAP} credits per press. Nothing is saved. Keep this screen open: each round takes a few minutes.</p>
      <p>
        <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="need a plumber" />{' '}
        <button disabled={busy || !ask.trim()} onClick={() => press(true)}>Agent search</button>{' '}
        {more && <button disabled={busy} onClick={() => press(false)}>Continue</button>}
      </p>
      {log.map((l, i) => <p key={i}>{l}</p>)}
      {rows.map((r) => (
        <p key={r.url}><strong>{r.verdict}</strong><br />{r.text} <a href={r.url}>Open</a></p>
      ))}
    </section>
  );
}
