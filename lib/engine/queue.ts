import { createAdminSupabase } from '@/lib/supabase/admin';
import { isPaused } from './control';
import { runMarketSquareSlice } from './runner';

const MAX_AT_ONCE = 3; // owner rule 9: 2 or 3 jobs at once
const STALE_MINUTES = 15; // a job still 'running' after this long was cut off (for example by a timeout)

type Batch = 'social' | 'websites';
type Job = { id: string; niche: string; batch: Batch };

// Only batches that have code appear here. The social batch is not built yet, so social jobs stay waiting.
const HANDLERS: Partial<Record<Batch, (jobId: string) => Promise<unknown>>> = {
  websites: (jobId) => runMarketSquareSlice(jobId),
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

/** Keep one Market Square job waiting. Slices are stateless (they skip URLs already seen), so one at a time is enough. */
async function seedWebsitesJob() {
  const { count } = await db()
    .from('scrape_jobs')
    .select('id', { count: 'exact', head: true })
    .eq('batch', 'websites')
    .in('status', ['waiting', 'running']);
  if (count) return;
  await db().from('scrape_jobs').insert({ niche: 'all', batch: 'websites', status: 'waiting' });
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

/** The queue consumer. Called by the cron route. Does nothing while the engine is paused. */
export async function runQueue() {
  if (await isPaused()) return { ran: false, why: 'paused' };
  await failStale();
  await seedWebsitesJob();
  const jobs = await claim(MAX_AT_ONCE);
  const results = await Promise.all(jobs.map((j) => HANDLERS[j.batch]!(j.id)));
  return { ran: true, jobs: jobs.length, results };
}
