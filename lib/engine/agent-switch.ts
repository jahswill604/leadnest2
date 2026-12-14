// Feature 084d. A lock (public.engine_kv), so the button, the minute timer and the heartbeat never run an agent step at the same time. Same idea as catchall-switch.ts.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { runAgentStep, type AgentStep } from './agent-run';

const LOCK_KEY = 'agent_lock';
const LOCK_MS = 90_000; // longer than a Vercel step can live, so a dead step frees itself
const FREE = '1970-01-01T00:00:00.000Z';

export async function runAgentOnce(opts: { manual?: boolean; cap?: number; start?: boolean } = {}): Promise<AgentStep> {
  const db = createAdminSupabase();
  await db.from('engine_kv').upsert({ key: LOCK_KEY, value: { until: FREE } }, { onConflict: 'key', ignoreDuplicates: true });
  const { data, error } = await db.from('engine_kv').update({ value: { until: new Date(Date.now() + LOCK_MS).toISOString() } })
    .eq('key', LOCK_KEY).lt('value->>until', new Date().toISOString()).select('key');
  if (error) throw new Error(error.message);
  if (!data?.length) return { outcome: 'waiting', why: 'An agent step is already running.' };
  try {
    return await runAgentStep(opts);
  } finally {
    await db.from('engine_kv').update({ value: { until: FREE } }).eq('key', LOCK_KEY);
  }
}
