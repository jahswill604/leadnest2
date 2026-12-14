'use client';

import { useEffect, useRef, useState } from 'react';
import { startDeepAction, startAllNichesAction, pollDeepAction, screenDeepAction } from './deep-actions';
import type { Found } from './everywhere-actions';
import type { AgentItem, AgentStatus, TraceLine } from '@/lib/engine/agent';
import { PRESS_CAP, MAX_ROUNDS, MIN_CAP, ALL_CAP, ALL_ROUNDS } from '@/lib/engine/agent-limits';
import { NICHES } from '@/lib/site';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const POLL_MS = 4_000; // how often the live activity refreshes
const ROUND_TIMEOUT_MS = 20 * 60_000;
const WEAK = 2; // 082f: a niche with fewer results than this gets another look in the next all-niches round
const ICON: Record<TraceLine['kind'], string> = { plan: '▶', think: '💭', search: '🔎', open: '📄', tool: '🔧', done: '✓', problem: '⚠️', agent: '👥' };
// 082m: the niche of a result, matched to the app's own niche names; anything else is "Other" (outside the app's niches) or "Not tagged".
const MINE = NICHES.map((n) => n.name);
const nicheOf = (raw?: string) => {
  const t = (raw ?? '').trim();
  if (!t) return 'Not tagged';
  return MINE.find((m) => m.toLowerCase() === t.toLowerCase()) ?? 'Other';
};
const otherName = (raw?: string) => (raw ?? '').replace(/^other:?\s*/i, '').trim() || 'unnamed';
const clock = (ms: number) => `${Math.floor(ms / 60_000)}m ${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}s`;

export function Deep() {
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [live, setLive] = useState<TraceLine[]>([]);
  const [working, setWorking] = useState('');
  const [meter, setMeter] = useState('');
  const [rows, setRows] = useState<(Found & { niche?: string })[]>([]);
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

  async function press(fresh: boolean, mode: 'one' | 'all' = 'one') {
    const all = mode === 'all';
    const rounds = all ? ALL_ROUNDS : MAX_ROUNDS;
    const gotBy: Record<string, number> = {};
    const keptBy: Record<string, number> = {};
    const otherKinds: Record<string, number> = {};
    let kept = 0;
    setBusy(true);
    setMore(false);
    setMeter('');
    if (fresh) { seen.current = new Set(); liveIds.current = new Set(); setRows([]); setLog([]); setLive([]); }
    let used = 0;
    let why = '';
    for (let round = 1; round <= rounds; round++) {
      // 082f: later all-niches rounds look again only at the niches that gave few or no results.
      // 082l: all-niches rounds: 1 = open search on every niche, 2 = sweep of every kind of place (Facebook included, nothing left out), 3+ = the thin niches again.
      const phase: 'open' | 'sweep' = all && round === 2 ? 'sweep' : 'open';
      const weak = all && round > 2 ? NICHES.filter((n) => (gotBy[n.name] ?? 0) < WEAK).map((n) => n.name) : [];
      if (all && round > 2 && weak.length === 0) { why = 'enough'; break; }
      const s = await (all ? startAllNichesAction([...seen.current], PRESS_CAP - used, weak, phase) : startDeepAction(ask, [...seen.current], PRESS_CAP - used)).catch(() => ({ ok: false as const, message: 'Could not start the agent.' }));
      if (!s.ok) { say(s.message); why = 'error'; break; }
      say(`Round ${round}: agent started with up to ${s.cap} credits.${s.note ? ` ${s.note}` : ''}${phase === 'sweep' ? ' Sweeping every kind of place one by one, Facebook and all other sites.' : ''}${weak.length ? ` Looking again at: ${weak.join(', ')}.` : ''} Watch its live activity below. Keep this screen open.`);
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
          setMeter(`Credits used: ${used + r.status.credits} (this job: ${r.status.credits} of ${s.cap})`);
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
      setMeter(`Credits used: ${used} (job ended)`);
      say(`Round ${round}: ${st.state === 'failed' ? `failed (${st.error})` : st.state === 'stopped' ? 'stopped at its credit cap' : 'finished'} after ${clock(Date.now() - began)}. ${st.items.length} found, ${st.credits} credits.`);
      if (st.note) say(`Round ${round}: ${st.note}`);
      if (all && st.state === 'stopped') say(`Capped run check: the job stopped at its credit cap and the ${st.items.length} results it had gathered were kept.`);
      if (all && st.state === 'failed' && /credit|max/i.test(st.error ?? '')) say('Capped run check: the job failed at its cap and its results were NOT kept. Tell Claude so the status reader can be fixed.');
      const fresh_: AgentItem[] = [];
      for (const it of st.items) if (!seen.current.has(it.url)) { seen.current.add(it.url); fresh_.push(it); const n = nicheOf(it.niche); gotBy[n] = (gotBy[n] ?? 0) + 1; if (n === 'Other') { const k = otherName(it.niche); otherKinds[k] = (otherKinds[k] ?? 0) + 1; } }
      let dup = 0, old = 0, hidden = 0, unknown = 0, shown = 0;
      for (let i = 0; i < fresh_.length; i += 6) {
        const r = await screenDeepAction(fresh_.slice(i, i + 6)).catch(() => null);
        if (!r) { say('A batch could not be checked.'); continue; }
        dup += r.dup; old += r.old; hidden += r.hidden; unknown += r.unknown; shown += r.rows.length;
        for (const row of r.rows) { const n = nicheOf(row.niche); keptBy[n] = (keptBy[n] ?? 0) + 1; kept += 1; }
        setRows((x) => [...x, ...r.rows]);
      }
      say(`Round ${round}: ${fresh_.length} new, ${shown} to check. Left out: ${hidden} not requests, ${old} older than 7 days, ${dup} already saved.${unknown ? ` ${unknown} with no date found.` : ''}`);
      if (st.state === 'failed') { why = 'error'; break; }
      if (fresh_.length === 0 && round > 1 && !all) { why = 'nothing new'; break; } // an all-niches press always runs its next round
      if (fresh_.length === 0) say(`Round ${round} found nothing new, so the next round tries again${all ? ' on every niche' : ''}.`); // 082j: an empty first round is retried once
      if (st.state === 'stopped' && !all) { why = 'cap'; break; } // an all-niches round that hit its cap still goes on to the next round
      if (PRESS_CAP - used < MIN_CAP) { why = 'press cap'; break; }
      if (round === rounds) why = all ? 'one job' : 'rounds';
    }
    const end: Record<string, string> = {
      'nothing new': 'Done: the last round found nothing new.',
      cap: 'Stopped: the agent hit its credit cap while still finding things. Press Continue to carry on.',
      'press cap': `Stopped: this press used about ${used} credits. Press Continue to spend more.`,
      rounds: `Stopped after ${MAX_ROUNDS} rounds. Press Continue if you want more.`,
      error: 'Stopped because of the problem above.',
      'one job': `Done: the all-niches job finished its ${ALL_ROUNDS} rounds.`,
      enough: `Done: every niche has ${WEAK} or more results.`,
    };
    say(`${end[why] ?? 'Done.'} About ${used} credits used.`);
    if (all) {
      say(`Tally: ${used} credits, ${kept} requests kept to check, ${kept ? `${Math.round(used / kept)} credits per kept request` : 'no kept requests'}.`);
      for (const n of NICHES) say(`${n.name}: ${gotBy[n.name] ?? 0} found, ${keptBy[n.name] ?? 0} kept to check`);
      const mine = NICHES.reduce((a, n) => a + (keptBy[n.name] ?? 0), 0);
      say(`Your ${NICHES.length} niches: ${mine} kept to check${mine ? `, ${Math.round(used / mine)} credits per kept request (counting all credits)` : ''}.`);
      if (gotBy['Other']) say(`Other niches (not in your app): ${gotBy['Other']} found, ${keptBy['Other'] ?? 0} kept to check. Kinds: ${Object.entries(otherKinds).map(([k, v]) => `${k} (${v})`).join(', ')}.`);
      if (gotBy['Not tagged']) say(`Not tagged with a niche: ${gotBy['Not tagged']} found, ${keptBy['Not tagged'] ?? 0} kept to check`);
      const none = NICHES.filter((n) => !gotBy[n.name]).map((n) => n.name);
      if (none.length) say(`No results at all for: ${none.join(', ')}. The agent may have skipped them.`);
    }
    setMore(!all && (why === 'cap' || why === 'press cap' || why === 'rounds'));
    setBusy(false);
  }

  return (
    <section className="container">
      <h2>Agent search</h2>
      <p>An AI agent searches many sites in rounds, up to {MAX_ROUNDS} rounds and {PRESS_CAP} credits per press. Its planning, searches and pages show live below. Nothing is saved. Keep this screen open.</p>
      <p>
        <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="for example: need a 2 bedroom flat" />{' '}
        <button disabled={busy || !ask.trim()} onClick={() => press(true)}>Agent search</button>{' '}
        <button disabled={busy} onClick={() => press(true, 'all')}>All niches, Port Harcourt (up to {ALL_ROUNDS} rounds, {ALL_CAP} credits each)</button>{' '}
        {more && <button disabled={busy} onClick={() => press(false)}>Continue</button>}
      </p>
      {working && <p><strong>{working}</strong></p>}
      {meter && <p><strong>{meter}</strong></p>}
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
      {[...rows].filter((r) => nicheOf(r.niche) !== 'Other').sort((a, b) => (MINE.indexOf(nicheOf(a.niche)) + 1 || 99) - (MINE.indexOf(nicheOf(b.niche)) + 1 || 99)).map((r) => (
        <p key={r.url}><strong>{r.verdict}</strong>{nicheOf(r.niche) !== 'Not tagged' && <> <em>[{nicheOf(r.niche)}]</em></>}<br />{r.text} <a href={r.url}>Open</a></p>
      ))}
      {rows.some((r) => nicheOf(r.niche) === 'Other') && <h3>Other niches (not in your app)</h3>}
      {rows.filter((r) => nicheOf(r.niche) === 'Other').map((r) => (
        <p key={r.url}><strong>{r.verdict}</strong> <em>[Other: {otherName(r.niche)}]</em><br />{r.text} <a href={r.url}>Open</a></p>
      ))}
    </section>
  );
}
