import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { when } from '../fmt';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Activity', robots: { index: false, follow: false } };

type Ev = { id: string; kind: string; message: string; resolved: boolean; created_at: string };
type Job = { id: string; niche: string; batch: string; status: string; checked: number; saved: number; rejected: number; credits_used: number; created_at: string };
type Day = { day: string; source: string; credits: number };

export default async function ActivityPage() {
  await requireAdmin();
  const db = createAdminSupabase();
  const since = new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10);
  const [ev, jobs, days] = await Promise.all([
    db.from('engine_events').select('id, kind, message, resolved, created_at').order('created_at', { ascending: false }).limit(60),
    db.from('scrape_jobs').select('id, niche, batch, status, checked, saved, rejected, credits_used, created_at').order('created_at', { ascending: false }).limit(20),
    db.from('credit_days').select('day, source, credits').gte('day', since).order('day', { ascending: false }),
  ]);

  const perDay = new Map<string, { websites: number; social: number; search: number }>();
  for (const r of (days.data ?? []) as Day[]) {
    const d = perDay.get(r.day) ?? { websites: 0, social: 0, search: 0 };
    if (r.source === 'social') d.social += r.credits;
    else if (r.source === 'search') d.search += r.credits;
    else d.websites += r.credits;
    perDay.set(r.day, d);
  }
  const dayRows = [...perDay.entries()].map(([day, v]) => ({ day, ...v, total: v.websites + v.social + v.search }));
  const max = Math.max(1, ...dayRows.map((d) => d.total));

  return (
    <main className="container adm">
      <h1>Activity</h1>

      <h2>Credits by day (last 14 days)</h2>
      <div className="adm-card">
        {dayRows.length === 0 && <p className="adm-muted">No credits counted yet.</p>}
        {dayRows.map((d) => (
          <div className="adm-day" key={d.day}>
            <p><strong>{d.day}</strong> <span className="adm-muted">Market Square {d.websites} / X {d.social} / Search {d.search}</span><b className="adm-count">{d.total}</b></p>
            <div className="adm-meter"><i style={{ width: `${Math.round((d.total / max) * 100)}%` }} /></div>
          </div>
        ))}
      </div>

      <h2>Recent jobs</h2>
      {(jobs.data ?? [] as Job[]).length === 0 && <div className="adm-card"><p className="adm-muted">No jobs yet.</p></div>}
      {((jobs.data ?? []) as Job[]).map((j) => (
        <div className="adm-card" key={j.id}>
          <p><strong>{j.niche}</strong> / {j.batch}: {j.status}</p>
          <p className="adm-muted">Checked {j.checked}, saved {j.saved}, rejected {j.rejected}, credits {j.credits_used}. {when(j.created_at)}</p>
        </div>
      ))}

      <h2>Alerts and owner actions</h2>
      {ev.error && <div className="adm-card"><p className="adm-error">Could not load the log.</p></div>}
      {((ev.data ?? []) as Ev[]).map((e) => (
        <div className="adm-card" key={e.id}>
          <p className={e.kind === 'alarm' || e.kind === 'error_streak' ? 'adm-error' : undefined}>{e.message}</p>
          <p className="adm-muted">{e.kind.replace('_', ' ')} / {e.resolved ? 'dismissed' : 'open'} / {when(e.created_at)}</p>
        </div>
      ))}
    </main>
  );
}
