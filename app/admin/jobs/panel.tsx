'use client';

import { useEffect, useState } from 'react';
import { Card } from '../live-log';
import { groupLines } from '@/lib/engine/log-groups';
import { JOB_NICHES } from '@/lib/jobs/niches';
import { LEVELS, JOB_TYPES, LEVEL_LABEL, TYPE_LABEL } from '@/lib/jobs/filters';
import { startJobSearchAction, stopJobSearchAction, jobActivityAction } from './actions';
import '../live-log.css';

type Data = Awaited<ReturnType<typeof jobActivityAction>>;

export function JobPanel() {
  const [form, setForm] = useState({ niche: '', country: 'Nigeria', state: '', city: '', remote: false, level: 'any', jobType: 'any' });
  const [d, setD] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let stop = false;
    async function load() {
      if (document.visibilityState !== 'visible') return;
      try {
        const r = await jobActivityAction();
        if (!stop) { setD(r); setFailed(false); }
      } catch (e) {
        console.error('job activity refresh failed', e);
        if (!stop) setFailed(true);
      }
    }
    load();
    const t = setInterval(load, 1500);
    return () => { stop = true; clearInterval(t); };
  }, []);

  async function act(job: () => Promise<string>) {
    setBusy(true);
    setMsg(null);
    try {
      setMsg(await job());
    } catch (e) {
      setMsg(`That did not work: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setBusy(false);
  }

  const field = (key: 'niche' | 'country' | 'state' | 'city', label: string, list?: string) => (
    <label style={{ display: 'block', marginBottom: 12 }}>
      {label}
      <input style={{ display: 'block', width: '100%', minHeight: 44, fontSize: 16 }} list={list} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );
  const open = d?.status === 'queued' || d?.status === 'running';

  return (
    <>
      <div className="adm-card">
        <h2>Job listings</h2>
        {field('niche', 'Niche (blank searches all)', 'job-niches')}
        <datalist id="job-niches">{JOB_NICHES.map((n) => <option key={n} value={n} />)}</datalist>
        {field('country', 'Country')}
        {field('state', 'State (optional)')}
        {field('city', 'City (optional)')}
        <label style={{ display: 'block', marginBottom: 12 }}>
          Job level
          <select style={{ display: 'block', width: '100%', minHeight: 44, fontSize: 16 }} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
            {LEVELS.map((v) => <option key={v} value={v}>{LEVEL_LABEL[v]}</option>)}
          </select>
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          Job type
          <select style={{ display: 'block', width: '100%', minHeight: 44, fontSize: 16 }} value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })}>
            {JOB_TYPES.map((v) => <option key={v} value={v}>{TYPE_LABEL[v]}</option>)}
          </select>
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <input type="checkbox" checked={form.remote} onChange={(e) => setForm({ ...form, remote: e.target.checked })} /> Include remote jobs
        </label>
        <div className="adm-row">
          <button className="adm-btn adm-primary" disabled={busy} onClick={() => act(() => startJobSearchAction(form))}>{busy ? 'Please wait...' : 'Search for job listing'}</button>
          {open && <button className="adm-btn adm-danger" disabled={busy} onClick={() => act(stopJobSearchAction)}>Stop</button>}
        </div>
        {msg && <p role="status">{msg}</p>}
      </div>

      <section className="adm-card lv">
        <h3 className="lv-title">Live activity</h3>
        {failed && <p className="adm-error">Could not refresh. Trying again.</p>}
        {d?.status && <p>Latest search: {d.status}, {d.niches.length} niche{d.niches.length === 1 ? '' : 's'}</p>}
        <ol className="lv-feed" aria-label="Activity, newest first">
          {d && d.lines.length === 0 && <li className="lv-empty">Nothing yet.</li>}
          {d && groupLines(d.lines, Date.now()).map((g) => <Card key={g.id} g={g} open={opened[g.id] ?? g.state === 'running'} onToggle={(v) => setOpened((o) => ({ ...o, [g.id]: v }))} />)}
        </ol>
      </section>
    </>
  );
}
