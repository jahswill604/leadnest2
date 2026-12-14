'use client';

import { useEffect, useState } from 'react';
import { activityAction } from './actions';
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
    const t = setInterval(load, 2500);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const lines = d?.lines ?? []; // newest first
  const latest = lines[0];
  const savedCount = lines.filter((l) => isSaved(l.message)).length;
  const checkCount = lines.filter((l) => isCheck(l.message)).length;
  const errorCount = lines.filter((l) => isError(l.message)).length;
  const test = (m: string) => (filter === 'saved' ? isSaved(m) : filter === 'check' ? isCheck(m) : filter === 'errors' ? isError(m) : true);
  const shown = lines.filter((l) => test(l.message));
  // A step that wrote a line in the last 90 seconds is running now, even when no research is open.
  const recent = !!latest && Date.now() - new Date(latest.at).getTime() < 90_000;

  let tone: 'run' | 'pause' | 'idle' = 'idle';
  let title = 'Idle';
  let text = 'Press Find leads now and the work will show here.';
  if (paused) {
    tone = 'pause';
    title = 'Stopped';
    text = 'Press Find leads now to start again.';
  } else if (active || recent) {
    tone = 'run';
    title = latest?.message.startsWith('Search:') ? 'Searching the web' : latest ? NOW_LABEL[latest.source] ?? latest.source : 'Research running';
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

      <ol className="lv-feed" aria-label="Activity, newest first">
        {d && shown.length === 0 && (
          <li className="lv-empty">{filter === 'all' ? 'Nothing yet.' : filter === 'saved' ? 'No saved leads in the recent lines.' : filter === 'check' ? 'Nothing to check in the recent lines.' : 'No errors in the recent lines.'}</li>
        )}
        {shown.map((l) => (
          <li key={l.id} className={isError(l.message) ? 'lv-bad' : isSaved(l.message) ? 'lv-good' : isCheck(l.message) ? 'lv-check' : ''}>
            <time>{clock(l.at)}</time>
            <span className="lv-msg"><em>{labelOf(l.source, l.message)}</em> {l.message}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
