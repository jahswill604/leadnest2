'use server';

import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logActivity, recentJobActivity } from '@/lib/engine/activity';
import { readJobSearch, nichesFor } from '@/lib/jobs/niches';
import { LEVEL_LABEL, TYPE_LABEL } from '@/lib/jobs/filters';

const db = () => createAdminSupabase();
const OPEN = ['queued', 'running'];

export async function startJobSearchAction(input: { niche: string; country: string; state: string; city: string; remote: boolean; level: string; jobType: string }) {
  await requireAdmin();
  const s = readJobSearch(input);
  if (!s) return 'Enter a country.';
  const open = await db().from('job_runs').select('id').in('status', OPEN).limit(1);
  if (open.error) throw new Error(open.error.message);
  if (open.data?.length) return 'A job search is already open. Press Stop first.';
  const run = await db().from('job_runs').insert(s).select('id').single();
  if (run.error) throw new Error(run.error.message);
  const niches = nichesFor(s);
  const rows = await db().from('job_run_niches').insert(niches.map((niche) => ({ run_id: run.data.id, niche })));
  if (rows.error) {
    await db().from('job_runs').update({ status: 'failed', finished_at: new Date().toISOString() }).eq('id', run.data.id);
    throw new Error(rows.error.message);
  }
  const where = [s.city, s.state, s.country].filter(Boolean).join(', ');
  await logActivity('jobs', `Job search started: ${niches.length === 1 ? niches[0] : `${niches.length} niches`} in ${where}${s.include_remote ? ' and remote' : ''}. ${LEVEL_LABEL[s.level]}, ${TYPE_LABEL[s.job_type]}.`);
  return 'Started. Keep this page open.';
}

export async function stopJobSearchAction() {
  await requireAdmin();
  const now = new Date().toISOString();
  const r = await db().from('job_runs').update({ status: 'stopped', finished_at: now }).in('status', OPEN).select('id');
  if (r.error) throw new Error(r.error.message);
  const ids = (r.data ?? []).map((x) => x.id);
  if (!ids.length) return 'Nothing to stop.';
  const n = await db().from('job_run_niches').update({ status: 'stopped' }).in('run_id', ids).in('status', OPEN);
  if (n.error) throw new Error(n.error.message);
  await logActivity('jobs', 'Job search stopped by you.');
  return 'Stopped.';
}

export async function jobActivityAction() {
  await requireAdmin();
  const run = await db().from('job_runs').select('id, status').order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (run.error) throw new Error(run.error.message);
  const niches = run.data ? await db().from('job_run_niches').select('niche, status, saved, to_check, skipped').eq('run_id', run.data.id).order('niche') : null;
  if (niches?.error) throw new Error(niches.error.message);
  return { lines: await recentJobActivity(80), status: run.data?.status ?? null, niches: niches?.data ?? [] };
}
