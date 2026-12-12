import { createAdminSupabase } from '@/lib/supabase/admin';
import { isPaused } from './control';
import { budgetLeft } from './budget';
import { logActivity } from './activity';
import { runMarketSquareSlice } from './runner';
import { runXSlice } from './social-run';
import { runWebSlice } from './web-run';

const MAX_AT_ONCE = 3; // owner rule 9: 2 or 3 jobs at once
const STALE_MINUTES = 15; // a job still 'running' after this long was cut off (for example by a timeout)

type Batch = 'social' | 'websites' | 'web';
type Job = { id: string; niche: string; batch: Batch };

// Only batches that have code appear here. Social = X (031). Websites = Market Square. Web = other platforms and AI-suggested sites (063, 064).
const HANDLERS: Partial<Record<Batch, (jobId: string) => Promise<unknown>>> = {
  social: (jobId) => runXSlice(jobId),
  websites: (jobId) => runMarketSquareSlice(jobId),
  web: (jobId) => runWebSlice(jobId),
};

const db = () => createAdminSupabase();
const iso = () => new Date().toISOString();

/** Jobs cut off mid-run would block the queue forever. Mark them failed so the next run can go on. */
async function failStale() {
  const cutoff = new Date(Date.now() - STALE_MINUTES * 60_000).toISOString();
  await db()
    .from('scrape_jobs')
    .update({ status: 'failed', error: `Cut off: no finish after ${STALE_MINUTES} minutes`, finished_at: iso(), updated_at: iso() })
    .eq('status', 'running')
    .lt('started_at', cutoff);
}

/** Keep one job per batch waiting. Slices are stateless (they skip posts and pages already seen), so one at a time is enough. */
async function seedJob(batch: Batch) {
  const { count } = await db()
    .from('scrape_jobs')
    .select('id', { count: 'exact', head: true })
    .eq('batch', batch)
    .in('status', ['waiting', 'running']);
  if (count) return;
  await db().from('scrape_jobs').insert({ niche: 'all', batch, status: 'waiting' });
}

/** Take up to `limit` waiting jobs that have a handler. The status check stops two runs taking the same job. */
async function claim(limit: number): Promise<Job[]> {
  const { data: waiting } = await db()
    .from('scrape_jobs')
    .select('id, niche, batch')
    .eq('status', 'waiting')
    .in('batch', Object.keys(HANDLERS))
    .limit(limit);
  const claimed: Job[] = [];
  for (const j of waiting ?? []) {
    const { data } = await db()
      .from('scrape_jobs')
      .update({ status: 'running', started_at: iso(), updated_at: iso() })
      .eq('id', j.id)
      .eq('status', 'waiting')
      .select('id')
      .maybeSingle();
    if (data) claimed.push(j as Job);
  }
  return claimed;
}

/** The queue consumer. Called by the cron route. Does nothing while the engine is paused or the day's credits are used up. */
export async function runQueue() {
  if (await isPaused()) {
    await logActivity('research', 'Round skipped: the engine is paused.');
    return { ran: false, why: 'paused' };
  }
  await failStale();
  const b = await budgetLeft();
  if (b.websites <= 0 && b.social <= 0) {
    await logActivity('research', `Round skipped: today's credits are used up (allowance ${b.allowance}, Market Square ${b.spent.websites}, X ${b.spent.social}).`);
    return { ran: false, why: 'daily credit budget used up', allowance: b.allowance, spent: b.spent };
  }
  await logActivity('research', `Round started. Allowance ${b.allowance}; used so far: Market Square ${b.spent.websites}, X ${b.spent.social}.`);
  await seedJob('social');
  await seedJob('websites');
  await seedJob('web');
  const jobs = await claim(MAX_AT_ONCE);
  const results = await Promise.all(jobs.map((j) => HANDLERS[j.batch]!(j.id)));
  await logActivity('research', `Round finished (${jobs.length} jobs).`);
  return { ran: true, jobs: jobs.length, allowance: b.allowance, spentBefore: b.spent, results };
}
