'use client';

import { useEffect, useRef, useState } from 'react';
import { startDeepAction, pollDeepAction, screenDeepAction } from './deep-actions';
import type { Found } from './everywhere-actions';
import type { AgentItem, AgentStatus, TraceLine } from '@/lib/engine/agent';
import { PRESS_CAP, MAX_ROUNDS, MIN_CAP } from '@/lib/engine/agent-limits';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const POLL_MS = 4_000; // how often the live activity refreshes
const ROUND_TIMEOUT_MS = 20 * 60_000;
const ICON: Record<TraceLine['kind'], string> = { plan: '▶', think: '💭', search: '🔎', open: '📄', tool: '🔧', done: '✓', problem: '⚠️', agent: '👥' };
const clock = (ms: number) => `${Math.floor(ms / 60_000)}m ${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}s`;

export function Deep() {
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [live, setLive] = useState<TraceLine[]>([]);
  const [working, setWorking] = useState('');
  const [rows, setRows] = useState<Found[]>([]);
  const [more, setMore] = useState(false);
  const seen = useRef<Set<string>>(new Set());
  const liveIds = useRef<Set<string>>(new Set());
  const since = useRef('');
  const box = useRef<HTMLDivElement>(null);
  const say = (m: string) => setLog((l) => [...l, m]);

  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [live.length]);

  const addLines = (ls: TraceLine[]) => {
    const fresh = ls.filter((l) => !liveIds.current.has(l.id));
    if (!fresh.length) return;
    for (const l of fresh) liveIds.current.add(l.id);
    since.current = fresh.reduce((m, l) => (l.at > m ? l.at : m), since.current);
    setLive((x) => [...x, ...fresh]);
  };

  async function press(fresh: boolean) {
    setBusy(true);
    setMore(false);
    if (fresh) { seen.current = new Set(); liveIds.current = new Set(); setRows([]); setLog([]); setLive([]); }
    let used = 0;
    let why = '';
    for (let round = 1; round <= MAX_ROUNDS; round++) {
      const s = await startDeepAction(ask, [...seen.current], PRESS_CAP - used).catch(() => ({ ok: false as const, message: 'Could not start the agent.' }));
      if (!s.ok) { say(s.message); why = 'error'; break; }
      say(`Round ${round}: agent started with up to ${s.cap} credits. Watch its live activity below. Keep this screen open.`);
      since.current = '';
      setLive((x) => [...x, { id: `round-${round}-${Date.now()}`, at: '', who: 'main', kind: 'plan', text: `Round ${round} started` }]);
      let st: AgentStatus | null = null;
      let misses = 0;
      const began = Date.now();
      while (Date.now() - began < ROUND_TIMEOUT_MS) {
        await sleep(POLL_MS);
        try {
          const r = await pollDeepAction(s.jobId, since.current, false);
          misses = 0;
          addLines(r.lines);
          setWorking(`Round ${round} working: ${clock(Date.now() - began)}`);
          if (r.status.state !== 'working') { st = r.status; break; }
        } catch {
          misses += 1;
          if (misses >= 6) break;
        }
      }
      setWorking('');
      if (!st) { say(`Round ${round}: lost track of the agent job. Press Agent search again; the credits it used show on your Firecrawl dashboard.`); why = 'error'; break; }
      // Lines can land a moment after the run ends, so look once more.
      await sleep(3000);
      const tail = await pollDeepAction(s.jobId, since.current, true).catch(() => null);
      if (tail) addLines(tail.lines);
      used += st.credits;
      say(`Round ${round}: ${st.state === 'failed' ? `failed (${st.error})` : st.state === 'stopped' ? 'stopped at its credit cap' : 'finished'} after ${clock(Date.now() - began)}. ${st.items.length} found, ${st.credits} credits.`);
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
      <p>An AI agent searches many sites in rounds, up to {MAX_ROUNDS} rounds and {PRESS_CAP} credits per press. Its planning, searches and pages show live below. Nothing is saved. Keep this screen open.</p>
      <p>
        <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="need a plumber" />{' '}
        <button disabled={busy || !ask.trim()} onClick={() => press(true)}>Agent search</button>{' '}
        {more && <button disabled={busy} onClick={() => press(false)}>Continue</button>}
      </p>
      {working && <p><strong>{working}</strong></p>}
      {live.length > 0 && (
        <div ref={box} style={{ maxHeight: 320, overflowY: 'auto', fontSize: 14, border: '1px solid #8884', borderRadius: 8, padding: 8, marginBottom: 12 }}>
          {live.map((l) => (
            <div key={l.id} style={{ opacity: l.kind === 'done' || l.kind === 'tool' ? 0.6 : 1, marginBottom: 4 }}>
              {ICON[l.kind]} {l.who !== 'main' && <em>[{l.who}] </em>}{l.text}
            </div>
          ))}
        </div>
      )}
      {log.map((l, i) => <p key={i}>{l}</p>)}
      {rows.map((r) => (
        <p key={r.url}><strong>{r.verdict}</strong><br />{r.text} <a href={r.url}>Open</a></p>
      ))}
    </section>
  );
}
