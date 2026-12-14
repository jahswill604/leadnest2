'use client';

import { useEffect, useState } from 'react';
import { activityAction } from './actions';
import { groupLines, countsOf, kindOf, type Group } from '@/lib/engine/log-groups';
import './live-log.css';

type Data = Awaited<ReturnType<typeof activityAction>>;
type Filter = 'all' | 'saved' | 'check' | 'errors';

const LABEL: Record<string, string> = { websites: 'Market Square', x: 'X', research: 'Research' };
const labelOf = (source: string, m: string) => (m.startsWith('Search:') ? 'Web search' : LABEL[source] ?? source);
const NOW_LABEL: Record<string, string> = { websites: 'Searching Market Square', x: 'Searching X', research: 'Research' };
const isError = (m: string) => /ERROR|FAILED|PAUSED/.test(m);
const isSaved = (m: string) => m.startsWith('SAVED') || m.includes('SAVED lead');
const isCheck = (m: string) => m.includes('UNCLEAR, waiting for you');
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

// Feature 052. Order on the page: the Now strip, then the feed (newest line first, fixed height, scrolls inside).
export function LiveLog({ active, paused = false }: { active: boolean; paused?: boolean }) {
  const [d, setD] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [opened, setOpened] = useState<Record<number, boolean>>({}); // what the owner opened or closed by hand

  useEffect(() => {
    let stop = false;
    let busy = false;
    async function load() {
      if (busy || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        const r = await activityAction();
        if (!stop) { setD(r); setFailed(false); }
      } catch (e) {
        console.error('live activity refresh failed', e);
        if (!stop) setFailed(true);
      } finally {
        busy = false;
      }
    }
    load();
    const t = setInterval(load, 1500);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const lines = d?.lines ?? []; // newest first
  const latest = lines[0];
  const savedCount = lines.filter((l) => isSaved(l.message)).length;
  const checkCount = lines.filter((l) => isCheck(l.message)).length;
  const errorCount = lines.filter((l) => isError(l.message)).length;
  const test = (m: string) => (filter === 'saved' ? isSaved(m) : filter === 'check' ? isCheck(m) : filter === 'errors' ? isError(m) : true);
  const shown = lines.filter((l) => test(l.message));
  const groups = groupLines(lines, Date.now());
  const runningGroup = groups.find((g) => g.kind === 'search' && g.state === 'running');
  // A step that wrote a line in the last 90 seconds is running now, even when no research is open.
  const recent = !!latest && Date.now() - new Date(latest.at).getTime() < 90_000;

  let tone: 'run' | 'pause' | 'idle' = 'idle';
  let title = 'Idle';
  let text = 'Press Find leads now and the work will show here.';
  if (paused) {
    tone = 'pause';
    title = 'Stopped';
    text = 'Press Find leads now to start again.';
  } else if (active || recent || runningGroup) {
    tone = 'run';
    title = runningGroup ? `Searching: ${runningGroup.title}` : latest?.message.startsWith('Search:') ? 'Searching the web' : latest ? NOW_LABEL[latest.source] ?? latest.source : 'Research running';
    text = latest ? latest.message : 'Starting...';
  } else if (latest) {
    text = `Last activity at ${clock(latest.at)}: ${latest.message}`;
  }

  return (
    <section className="adm-card lv">
      <h3 className="lv-title">Live activity</h3>

      <div className={`lv-now lv-now-${tone}`} role="status" aria-live="polite">
        <span className={tone === 'run' ? 'lv-spin' : tone === 'pause' ? 'lv-dot lv-dot-pause' : 'lv-dot'} />
        <div className="lv-now-body">
          <strong>{title}</strong>
          <span className={latest && isError(latest.message) && tone === 'run' ? 'lv-now-text lv-bad' : 'lv-now-text'}>{text}</span>
        </div>
      </div>

      {failed && <p className="adm-error">Could not refresh. Trying again. Check your connection.</p>}
      {!d && !failed && <p className="adm-muted">Loading...</p>}

      <div className="lv-chips" role="group" aria-label="Filter activity">
        <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
        <button type="button" aria-pressed={filter === 'saved'} onClick={() => setFilter('saved')}>Saved {savedCount}</button>
        <button type="button" aria-pressed={filter === 'check'} onClick={() => setFilter('check')}>To check {checkCount}</button>
        <button type="button" aria-pressed={filter === 'errors'} onClick={() => setFilter('errors')}>Errors {errorCount}</button>
      </div>

      {filter === 'all' ? (
        <ol className="lv-feed" aria-label="Activity, newest first">
          {d && groups.length === 0 && <li className="lv-empty">Nothing yet.</li>}
          {groups.map((g) => <Card key={g.id} g={g} open={opened[g.id] ?? g.state === 'running'} onToggle={(v) => setOpened((o) => ({ ...o, [g.id]: v }))} />)}
        </ol>
      ) : (
        <ol className="lv-feed" aria-label="Activity, newest first">
          {d && shown.length === 0 && (
            <li className="lv-empty">{filter === 'saved' ? 'No saved leads in the recent lines.' : filter === 'check' ? 'Nothing to check in the recent lines.' : 'No errors in the recent lines.'}</li>
          )}
          {shown.map((l) => <li key={l.id} className={`lv-row lv-${kindOf(l.message)}`}><time>{clock(l.at)}</time><span className="lv-msg"><em>{labelOf(l.source, l.message)}</em> {l.message}</span></li>)}
        </ol>
      )}
    </section>
  );
}

const ICON: Record<string, string> = { saved: '✓', check: '?', skipped: '–', error: '!', plain: '·' };
const link = (m: string) => {
  const hit = m.match(/(https?:\/\/\S+)$/);
  if (!hit) return <>{m}</>;
  const url = hit[1];
  const short = url.replace(/^https?:\/\/(www\.)?/, '').replace(/([?&]url=)[^&]{12,}/, '$1...').slice(0, 56);
  return <>{m.slice(0, hit.index)}<a href={url} target="_blank" rel="noreferrer noopener">{short}</a></>;
};

/** Feature 086. One card per search, like a task in a chat: a spinner while it works, a tick when done, and a dropdown with every result inside. */
export function Card({ g, open, onToggle }: { g: Group; open: boolean; onToggle: (v: boolean) => void }) {
  if (g.kind === 'line') {
    const k = kindOf(g.title);
    return (
      <li className={`lv-row lv-${k}`}>
        <time>{clock(g.at)}</time>
        <span className="lv-msg"><em>{LABEL.research}</em> {g.title}{g.repeats > 1 ? <b className="lv-x"> x{g.repeats}</b> : null}</span>
      </li>
    );
  }
  const c = countsOf(g);
  return (
    <li className="lv-card">
      <details open={open} onToggle={(e) => onToggle((e.currentTarget as HTMLDetailsElement).open)}>
        <summary>
          <span className={g.state === 'running' ? 'lv-spin' : g.state === 'failed' ? 'lv-mark lv-mark-bad' : 'lv-mark'}>{g.state === 'running' ? '' : g.state === 'failed' ? '!' : '✓'}</span>
          <span className="lv-card-body">
            <strong>Searching {g.title}</strong>
            <span className="lv-sub">{clock(g.at)} · {g.state === 'running' ? `working... ${g.lines.length} lines so far` : g.summary}</span>
            {(c.saved > 0 || c.check > 0) && (
              <span className="lv-pills">
                {c.saved > 0 && <i className="lv-pill lv-pill-good">{c.saved} saved</i>}
                {c.check > 0 && <i className="lv-pill lv-pill-check">{c.check} to check</i>}
              </span>
            )}
          </span>
        </summary>
        <ol className="lv-inner">
          {g.lines.length === 0 && <li className="lv-plain">Waiting for results...</li>}
          {g.lines.map((l) => {
            const k = kindOf(l.message);
            return <li key={l.id} className={`lv-in lv-${k}`}><span className="lv-ico">{ICON[k]}</span><span className="lv-msg">{link(l.message)}</span></li>;
          })}
        </ol>
      </details>
    </li>
  );
}
