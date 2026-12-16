'use client';

import { useEffect, useState } from 'react';
import { Card } from '../live-log';
import { groupLines } from '@/lib/engine/log-groups';
import { JOB_NICHES } from '@/lib/jobs/niches';
import { PILOT_ROLES } from '@/lib/jobs/pilot-roles';
import { COUNTRIES, STATES, citiesFor } from '@/lib/jobs/places';
import { LEVELS, JOB_TYPES, LEVEL_LABEL, TYPE_LABEL } from '@/lib/jobs/filters';
import { CAPS } from '@/lib/engine/agent-run-calc';
import type { JobActivity } from '@/lib/jobs/activity';
import { startJobSearchAction, stopJobSearchAction } from './actions';
import { startJobAgentAction, stopJobAgentAction } from './agent-actions';
import '../live-log.css';

type Data = JobActivity;

export function JobPanel() {
  const [form, setForm] = useState({ niche: '', country: 'Nigeria', state: '', city: '', remote: false, level: 'any', jobType: 'any' });
  const [cap, setCap] = useState<number>(CAPS[0]);
  const [d, setD] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let stop = false;
    let loading = false;
    async function load() {
      if (document.visibilityState !== 'visible' || loading) return;
      loading = true;
      try {
        // A normal request, not a server action: server actions run one after another,
        // so a long search step used to hold the refresh back.
        const res = await fetch('/admin/jobs/activity', { cache: 'no-store' });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const r = (await res.json()) as Data;
        if (!stop) { setD(r); setFailed(false); }
      } catch (e) {
        console.error('job activity refresh failed', e);
        if (!stop) setFailed(true);
      }
      loading = false;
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

  const box = { display: 'block', width: '100%', minHeight: 44, fontSize: 16 } as const;
  const wrap = { display: 'block', marginBottom: 12 } as const;
  const cities = citiesFor(form.state);
  const open = d?.status === 'queued' || d?.status === 'running';

  return (
    <>
      <div className="adm-card">
        <h2>Job listings</h2>
        <label style={wrap}>
          Niche or role
          <select style={box} value={form.niche} onChange={(e) => setForm({ ...form, niche: e.target.value })}>
            <option value="">All niches</option>
            <optgroup label="Niches">{JOB_NICHES.map((n) => <option key={n} value={n}>{n}</option>)}</optgroup>
            <optgroup label="Roles">{PILOT_ROLES.map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}</optgroup>
          </select>
        </label>
        <label style={wrap}>
          Country
          <select style={box} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
            {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label style={wrap}>
          State
          <select style={box} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value, city: '' })}>
            <option value="">Any state</option>
            {STATES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label style={wrap}>
          City
          <select style={box} value={form.city} disabled={cities.length === 0} onChange={(e) => setForm({ ...form, city: e.target.value })}>
            <option value="">{cities.length === 0 ? (form.state ? 'Whole state' : 'Pick a state first') : 'Any city'}</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label style={wrap}>
          Job level
          <select style={box} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
            {LEVELS.map((v) => <option key={v} value={v}>{LEVEL_LABEL[v]}</option>)}
          </select>
        </label>
        <label style={wrap}>
          Job type
          <select style={box} value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })}>
            {JOB_TYPES.map((v) => <option key={v} value={v}>{TYPE_LABEL[v]}</option>)}
          </select>
        </label>
        <label style={wrap}>
          Remote jobs
          <select style={box} value={form.remote ? 'yes' : 'no'} onChange={(e) => setForm({ ...form, remote: e.target.value === 'yes' })}>
            <option value="no">Not included</option>
            <option value="yes">Included</option>
          </select>
        </label>
        <div className="adm-row">
          <button className="adm-btn adm-primary" disabled={busy} onClick={() => act(() => startJobSearchAction(form))}>{busy ? 'Please wait...' : 'Search'}</button>
          {open && <button className="adm-btn adm-danger" disabled={busy} onClick={() => act(stopJobSearchAction)}>Stop</button>}
        </div>
        <label style={{ ...wrap, marginTop: 16 }}>
          Agent credit cap (most credits one agent run may use)
          <select style={box} value={cap} onChange={(e) => setCap(Number(e.target.value))}>
            {CAPS.map((c) => <option key={c} value={c}>{c} credits</option>)}
          </select>
        </label>
        <div className="adm-row">
          <button className="adm-btn adm-primary" disabled={busy} onClick={() => act(() => startJobAgentAction(form, cap))}>{busy ? 'Please wait...' : 'Search with agents'}</button>
          <button className="adm-btn adm-danger" disabled={busy} onClick={() => act(stopJobAgentAction)}>Stop agent</button>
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
