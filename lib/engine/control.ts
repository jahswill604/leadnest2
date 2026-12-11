import { createAdminSupabase } from '@/lib/supabase/admin';

// The pause switch lives in public.engine_control (one row, id = 1).
const db = () => createAdminSupabase();
const now = () => new Date().toISOString();

export async function isPaused(): Promise<boolean> {
  const { data } = await db().from('engine_control').select('paused').eq('id', 1).single();
  return data?.paused === true;
}

export async function pauseState() {
  const { data } = await db().from('engine_control').select('paused, pause_reason, paused_at').eq('id', 1).single();
  return data ?? { paused: false, pause_reason: null, paused_at: null };
}

export async function setPaused(paused: boolean, reason: string | null) {
  await db()
    .from('engine_control')
    .update({
      paused,
      pause_reason: paused ? reason : null,
      paused_at: paused ? now() : null,
      updated_at: now(),
    })
    .eq('id', 1);
}

/** Checked before every page. Says why the running slice must stop, or null to carry on. */
export async function haltReason(jobId: string): Promise<'paused' | 'stopped' | null> {
  const [c, j] = await Promise.all([
    db().from('engine_control').select('paused').eq('id', 1).single(),
    db().from('scrape_jobs').select('status').eq('id', jobId).single(),
  ]);
  if (j.data?.status === 'stopped') return 'stopped';
  return c.data?.paused === true ? 'paused' : null;
}

/** Stop one job. Nothing is deleted; leads and history stay. */
export async function stopJob(jobId: string) {
  await db().from('scrape_jobs').update({ status: 'stopped', finished_at: now(), updated_at: now() }).eq('id', jobId);
}

/** Stop everything: engine paused and every open job marked stopped. Resume brings the engine back. */
export async function stopAll(reason: string) {
  await setPaused(true, reason);
  await db()
    .from('scrape_jobs')
    .update({ status: 'stopped', finished_at: now(), updated_at: now() })
    .in('status', ['waiting', 'running', 'paused']);
}
