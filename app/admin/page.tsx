import Link from 'next/link';
import Icon from '@/components/Icon';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { pauseState } from '@/lib/engine/control';
import { openEvents } from '@/lib/engine/events';
import { budgetLeft } from '@/lib/engine/budget';
import { researchState } from '@/lib/engine/research';
import { isStalled } from '@/lib/engine/research-calc';
import { parseState, STATE_KEY } from '@/lib/engine/catchall-state';
import { rollBudget, searchDailyCap } from '@/lib/engine/catchall-budget-calc';
import { AGENT_RUN_KEY, parseAgentRun } from '@/lib/engine/agent-run-calc';
import { dismissAction } from './actions';
import { ControlPanel } from './control-panel';
import { AgentPanel } from './agent-panel';
import { LiveLog } from './live-log';
import { LeadCounts } from './lead-counts';
import './admin.css';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Find leads now runs one search step from this page
export const metadata = { title: 'Engine', robots: { index: false, follow: false } };

// Feature 085 (owner: clean up the admin page). One button, the live activity and the leads. Credits and reset are in Settings.
// Feature 084d2: the Firecrawl agent card (status, cap 100/200/300, Run agent) sits under the main button.
// Feature 104: four number tiles on top (each one links to where you act on it), the two control cards side by side on wide screens.
export default async function AdminPage() {
  await requireAdmin();
  const db = createAdminSupabase();
  const [state, events, leads, unclear, research, budget, searchRow, agentRow] = await Promise.all([
    pauseState(),
    openEvents(),
    db.from('leads').select('id', { count: 'exact', head: true }),
    db.from('leads').select('id', { count: 'exact', head: true }).eq('intent_status', 'unclear'),
    researchState(),
    budgetLeft().catch(() => null),
    db.from('engine_kv').select('value').eq('key', STATE_KEY).maybeSingle(),
    db.from('engine_kv').select('value').eq('key', AGENT_RUN_KEY).maybeSingle(),
  ]);
  const now = new Date();
  const cap = searchDailyCap(process.env.SEARCH_DAILY_CAP);
  const search = rollBudget(parseState(searchRow.data?.value, now, cap).budget, now, cap);
  const stalled = isStalled(research, state.paused, now);
  const agent = parseAgentRun(agentRow.data?.value);

  return (
    <main className="container adm">
      <div className="adm-head">
        <div>
          <h1>Engine</h1>
          <p className="adm-sub">Find leads, watch the engine work and keep an eye on today&apos;s credits.</p>
        </div>
      </div>

      <section className="adm-kpis" aria-label="At a glance">
        <Link href="/admin/leads" className="adm-kpi">
          <span className="adm-kpi-ico"><Icon name="inbox" size={22} /></span>
          <div className="adm-kpi-text"><b>{leads.count ?? 0}</b><small>Leads stored</small></div>
        </Link>
        <Link href="/admin/unclear" className="adm-kpi">
          <span className="adm-kpi-ico"><Icon name="help" size={22} /></span>
          <div className="adm-kpi-text"><b>{unclear.count ?? 0}</b><small>Waiting for you</small></div>
        </Link>
        <div className="adm-kpi">
          <span className="adm-kpi-ico"><Icon name="zap" size={22} /></span>
          <div className="adm-kpi-text"><b>{budget ? `${budget.spent.websites + budget.spent.social} / ${budget.allowance}` : '—'}</b><small>Market Square and X credits today</small></div>
        </div>
        <div className="adm-kpi">
          <span className="adm-kpi-ico"><Icon name="search" size={22} /></span>
          <div className="adm-kpi-text"><b>{search.spentToday} / {cap}</b><small>Web searches today</small></div>
        </div>
      </section>

      <div className="adm-grid2">
        <ControlPanel paused={state.paused} active={research.research_active} stalled={stalled} auto={research.auto_mode} />
        <AgentPanel
          working={agent.phase === 'working'} round={agent.round} cap={agent.cap} startedAt={agent.startedAt} finishedAt={agent.finishedAt}
          saved={agent.saved} unclear={agent.unclear} credits={agent.credits} note={agent.note}
        />
      </div>

      <LiveLog active={research.research_active} paused={state.paused} />

      {events.length > 0 && <h2>Alerts</h2>}
      {events.map((e) => (
        <div className="adm-card adm-alert" key={e.id}>
          <p>{e.message}</p>
          <form action={dismissAction.bind(null, e.id)}><button className="adm-btn">Dismiss</button></form>
        </div>
      ))}

      <h2>Leads by category</h2>
      <LeadCounts />
    </main>
  );
}
