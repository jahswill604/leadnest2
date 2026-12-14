import { requireAdmin } from '@/lib/admin';
import { pauseState } from '@/lib/engine/control';
import { researchState } from '@/lib/engine/research';
import { EngineSwitches } from './engine-switches';
import { cycleRow, cycleStats } from '@/lib/engine/x-cycle';
import { CyclePanel } from './cycle-panel';
import { budgetLeft } from '@/lib/engine/budget';
import { CreditPanel } from '../credit-panel';
import { ResetPanel } from '../reset-panel';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // the query cycle runs as server actions of this page
export const metadata = { title: 'Settings', robots: { index: false, follow: false } };

// Names only. Values are never read out or shown.
const CHECKS: { name: string; why: string; any?: string[] }[] = [
  { name: 'CLERK_SECRET_KEY', why: 'Sign-in and sign-up' },
  { name: 'SUPABASE_SERVICE_ROLE_KEY', why: 'Database access for the engine and this admin area' },
  { name: 'FIRECRAWL_API_KEYS', why: 'Reading pages and searching (any one of the two Firecrawl variables is enough)', any: ['FIRECRAWL_API_KEYS', 'FIRECRAWL_API_KEY'] },
  { name: 'FIRECRAWL_API_KEY', why: 'Older single Firecrawl key, kept as the last fallback', any: ['FIRECRAWL_API_KEYS', 'FIRECRAWL_API_KEY'] },
  { name: 'ENGINE_TRIGGER_SECRET', why: 'Lets the daily trigger start the engine (this or CRON_SECRET)', any: ['ENGINE_TRIGGER_SECRET', 'CRON_SECRET'] },
  { name: 'CRON_SECRET', why: 'Lets Vercel cron start the engine (this or ENGINE_TRIGGER_SECRET)', any: ['ENGINE_TRIGGER_SECRET', 'CRON_SECRET'] },
  { name: 'GROQ_API_KEY', why: 'AI intent check, the listed-leads scan and the weekly X query cycle' },
  { name: 'ADMIN_USER_IDS', why: 'Who may open this admin area' },
];

const LINKS = [
  { label: 'Vercel dashboard', href: 'https://vercel.com/dashboard' },
  { label: 'Supabase project', href: 'https://supabase.com/dashboard/project/ppnarptiwftdgkwstklt' },
  { label: 'Clerk dashboard', href: 'https://dashboard.clerk.com' },
  { label: 'Firecrawl dashboard', href: 'https://www.firecrawl.dev/app' },
  { label: 'GitHub repository', href: 'https://github.com/jahswill604/leadnest2' },
];

export default async function SettingsPage() {
  await requireAdmin();
  const [state, research, cycle, stats] = await Promise.all([pauseState(), researchState(), cycleRow(), cycleStats()]);
  const budget = await budgetLeft().catch(() => null);
  const set = (n: string) => Boolean(process.env[n]?.trim());
  const admins = (process.env.ADMIN_USER_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean).length;
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);

  return (
    <main className="container adm">
      <h1>Settings</h1>

      <h2>Engine switches</h2>
      <EngineSwitches auto={research.auto_mode} paused={state.paused} pauseReason={state.pause_reason} />

      {budget && <CreditPanel base={budget.base} bonus={budget.bonus} spent={budget.spent.websites + budget.spent.social} />}

      <h2>X queries</h2>
      <CyclePanel stats={stats} enabled={cycle.enabled} running={cycle.phase === 'running'} left={cycle.todo.length} lastRun={cycle.last_run_at} note={cycle.note} />

      <h2>Vercel variables</h2>
      <div className="adm-card">
        {CHECKS.map((c) => {
          const ok = c.any ? c.any.some(set) : set(c.name);
          const own = set(c.name);
          return (
            <p key={c.name}>
              <strong>{c.name}</strong>: <span className={own ? 'adm-good' : ok ? 'adm-muted' : 'adm-error'}>{own ? 'set' : ok ? 'not set (not needed)' : 'MISSING'}</span>
              <br /><span className="adm-muted">{c.why}</span>
            </p>
          );
        })}
        <p className="adm-muted">Only the names are checked. The values are never shown. To change one, edit it in Vercel and redeploy.</p>
      </div>

      <h2>This version of the site</h2>
      <div className="adm-card">
        <p>Environment: <strong>{process.env.VERCEL_ENV ?? 'local'}</strong></p>
        <p>Live commit: <strong>{commit ?? 'unknown'}</strong></p>
        <p>Owner accounts allowed here: <strong>{admins}</strong></p>
      </div>

      <h2>Quick links</h2>
      <div className="adm-card">
        {LINKS.map((l) => <p key={l.href}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></p>)}
      </div>

      <ResetPanel />
    </main>
  );
}
