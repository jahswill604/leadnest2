import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { pauseState } from '@/lib/engine/control';
import { openEvents } from '@/lib/engine/events';
import { budgetLeft } from '@/lib/engine/budget';
import { researchState } from '@/lib/engine/research';
import { pauseAction, resumeAction, stopAllAction, stopJobAction, dismissAction } from './actions';
import { ResearchPanel } from './research-panel';
import { LiveLog } from './live-log';
import './admin.css';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // the Run research button calls steps from this page; each step needs up to a minute
export const metadata = { title: 'Engine control', robots: { index: false, follow: false } };

export default async function AdminPage() {
  await requireAdmin();
  const db = createAdminSupabase();
  const today = new Date().toISOString().slice(0, 10);
  const [state, events, jobs, todays, leadCount, research, budget] = await Promise.all([
    pauseState(),
    openEvents(),
    db.from('scrape_jobs').select('id, niche, batch, status, checked, saved, rejected, credits_used, created_at').order('created_at', { ascending: false }).limit(10),
    db.from('scrape_jobs').select('credits_used').gte('created_at', today),
    db.from('leads').select('id', { count: 'exact', head: true }),
    researchState(),
    budgetLeft().catch(() => null),
  ]);
  const credits = (todays.data ?? []).reduce((n, r) => n + (r.credits_used ?? 0), 0);

  return (
    <main className="container adm">
      <h1>Engine control</h1>
      <p className={state.paused ? 'adm-state adm-paused' : 'adm-state adm-running'}>
        {state.paused ? `Paused. ${state.pause_reason ?? ''}` : 'Running. Research starts when you press the button, or by itself if Automatic is on.'}
      </p>
      <p className="adm-muted">Credits used today: {credits}. Leads stored: {leadCount.count ?? 0}.</p>
      {budget && (
        <p className="adm-muted">
          Today's credit allowance: {budget.allowance}. Counted so far: {budget.spent.websites + budget.spent.social} (Market Square {budget.spent.websites}, X {budget.spent.social}).
        </p>
      )}

      <h2>Research</h2>
      <ResearchPanel
        auto={research.auto_mode}
        active={research.research_active}
        finishedAt={research.research_finished_at}
        steps={research.research_steps}
        credits={research.research_credits}
        note={research.research_note}
      />

      <LiveLog active={research.research_active} />

      <div className="adm-row">
        {state.paused ? (
          <form action={resumeAction}><button className="adm-btn adm-primary">Resume</button></form>
        ) : (
          <form action={pauseAction}><button className="adm-btn">Pause</button></form>
        )}
        <form action={stopAllAction}><button className="adm-btn adm-danger">Stop everything</button></form>
      </div>
      <p className="adm-muted">Pause keeps all work and waits. Stop everything marks open jobs stopped. Both keep every lead and every record, and Resume starts the engine again.</p>

      <h2>Alerts</h2>
      {events.length === 0 && <p className="adm-muted">No open alerts.</p>}
      {events.map((e) => (
        <div className="adm-card" key={e.id}>
          <p>{e.message}</p>
          <p className="adm-muted">{new Date(e.created_at).toUTCString()}</p>
          <form action={dismissAction.bind(null, e.id)}><button className="adm-btn">Dismiss</button></form>
        </div>
      ))}

      <h2>Latest jobs</h2>
      {(jobs.data ?? []).map((j) => (
        <div className="adm-card" key={j.id}>
          <p><strong>{j.niche}</strong> / {j.batch}: {j.status}</p>
          <p className="adm-muted">Checked {j.checked}, saved {j.saved}, rejected {j.rejected}, credits {j.credits_used}</p>
          {(j.status === 'running' || j.status === 'waiting' || j.status === 'paused') && (
            <form action={stopJobAction.bind(null, j.id)}><button className="adm-btn">Stop this job</button></form>
          )}
        </div>
      ))}
    </main>
  );
}
