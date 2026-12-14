// Feature 084c/085. A lock (in public.engine_kv), so the button, the minute timer and the heartbeat never run a search step at the same time.
// The owner's Automatic switch (engine_control.auto_mode) decides whether the heartbeat searches by itself.
// Feature 089: the "every phrase was used in the last 3 hours" early stop is gone. A step now decides for itself, through the search round
// (catchall-round-calc.ts): it asks Groq for more phrases when they run low, and the round ends (then the 4 hour rest) when searches stop finding anything new.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { runCatchallStep, type StepResult } from './catchall-run';
import { emptyTally } from './catchall-calc';

const LOCK_KEY = 'search_lock';
const LOCK_MS = 90_000; // longer than a Vercel step can live, so a dead step frees itself
const FREE = '1970-01-01T00:00:00.000Z';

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
