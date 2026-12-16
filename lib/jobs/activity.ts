// Chunk A. The live feed read, shared by the route and the action. Server only.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { recentJobActivity } from '@/lib/engine/activity';

export async function readJobActivity() {
  const db = createAdminSupabase();
  const run = await db.from('job_runs').select('id, status').order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (run.error) throw new Error(run.error.message);
  const niches = run.data ? await db.from('job_run_niches').select('niche, status, saved, to_check, skipped').eq('run_id', run.data.id).order('niche') : null;
  if (niches?.error) throw new Error(niches.error.message);
  return { lines: await recentJobActivity(80), status: run.data?.status ?? null, niches: niches?.data ?? [] };
}

export type JobActivity = Awaited<ReturnType<typeof readJobActivity>>;
