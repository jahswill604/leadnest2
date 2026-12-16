import { createAdminSupabase } from '@/lib/supabase/admin';
import { budgetLeft } from './budget';

// Feature 039. A plain-words diary of what the engine is doing, shown live on /admin.
// Writing to it never throws: losing a line must not stop a scrape.
export type ActivitySource = 'websites' | 'x' | 'research' | 'jobs';
const db = () => createAdminSupabase();

export async function logActivity(source: ActivitySource, message: string) {
  try {
    await db().from('engine_log').insert({ source, message: message.slice(0, 300) });
  } catch (e) {
    console.error('activity log failed', e instanceof Error ? e.message : e);
  }
}

// Feature 114: job search lines have their own live view, so they are kept out of the lead one.
export async function recentActivity(limit = 80) {
  const { data } = await db().from('engine_log').select('id, at, source, message').neq('source', 'jobs').order('id', { ascending: false }).limit(limit);
  return (data ?? []) as { id: number; at: string; source: string; message: string }[];
}

export async function recentJobActivity(limit = 80) {
  const { data } = await db().from('engine_log').select('id, at, source, message').eq('source', 'jobs').order('id', { ascending: false }).limit(limit);
  return (data ?? []) as { id: number; at: string; source: string; message: string }[];
}

/** Counters for the top of the live view. */
export async function progress() {
  const since = new Date(Date.now() - 20 * 3_600_000).toISOString();
  const x = () => db().from('sources').select('id', { count: 'exact', head: true }).eq('platform', 'x').eq('kind', 'query');
  const [total, done, leads, rejected, b] = await Promise.all([
    x(),
    x().gte('last_checked_at', since),
    db().from('leads').select('id', { count: 'exact', head: true }),
    db().from('rejected_items').select('id', { count: 'exact', head: true }),
    budgetLeft().catch(() => null),
  ]);
  return {
    queriesTotal: total.count ?? 0,
    queriesDone: done.count ?? 0,
    leads: leads.count ?? 0,
    rejected: rejected.count ?? 0,
    allowance: b?.allowance ?? 0,
    spentWebsites: b?.spent.websites ?? 0,
    spentX: b?.spent.social ?? 0,
  };
}
