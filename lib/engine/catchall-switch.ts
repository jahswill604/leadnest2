// Feature 084c. The search engine's ON/OFF switch (OFF by default) and a lock, so the button and the daily tick never run a step at the same time.
// Both live in public.engine_kv.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { runCatchallStep, type StepResult } from './catchall-run';
import { emptyTally } from './catchall-calc';

const SWITCH_KEY = 'search_switch';
const LOCK_KEY = 'search_lock';
const LOCK_MS = 90_000; // longer than a Vercel step can live, so a dead step frees itself
const FREE = '1970-01-01T00:00:00.000Z';

export async function searchOn(): Promise<boolean> {
  const { data } = await createAdminSupabase().from('engine_kv').select('value').eq('key', SWITCH_KEY).maybeSingle();
  return (data?.value as { on?: unknown } | null)?.on === true;
}

export async function setSearchOn(on: boolean) {
  const { error } = await createAdminSupabase().from('engine_kv').upsert({ key: SWITCH_KEY, value: { on } }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
}

export async function runSearchOnce(opts: { manual?: boolean; budgetMs?: number } = {}): Promise<StepResult | { outcome: 'busy'; why: string; tally: ReturnType<typeof emptyTally> }> {
  const db = createAdminSupabase();
  await db.from('engine_kv').upsert({ key: LOCK_KEY, value: { until: FREE } }, { onConflict: 'key', ignoreDuplicates: true });
  const { data, error } = await db.from('engine_kv').update({ value: { until: new Date(Date.now() + LOCK_MS).toISOString() } })
    .eq('key', LOCK_KEY).lt('value->>until', new Date().toISOString()).select('key');
  if (error) throw new Error(error.message);
  if (!data?.length) return { outcome: 'busy', why: 'A search step is already running.', tally: emptyTally() };
  try {
    return await runCatchallStep(opts);
  } finally {
    await db.from('engine_kv').update({ value: { until: FREE } }).eq('key', LOCK_KEY);
  }
}
