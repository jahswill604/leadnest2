import { createAdminSupabase } from '@/lib/supabase/admin';

export type EventKind = 'alarm' | 'error_streak' | 'owner_action' | 'info';

// The alert log the owner reads on /admin. Server only.
export async function logEvent(kind: EventKind, message: string, jobId?: string) {
  await createAdminSupabase()
    .from('engine_events')
    .insert({ kind, message, job_id: jobId ?? null, resolved: kind === 'owner_action' || kind === 'info' });
}

export async function openEvents(limit = 20) {
  const { data } = await createAdminSupabase()
    .from('engine_events')
    .select('id, kind, message, created_at')
    .eq('resolved', false)
    .order('created_at', { ascending: false })
    .limit(limit);
  return data ?? [];
}

export async function resolveEvent(id: string) {
  await createAdminSupabase().from('engine_events').update({ resolved: true }).eq('id', id);
}
