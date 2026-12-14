// Feature 084c/085. A lock (in public.engine_kv), so the button, the minute timer and the heartbeat never run a search step at the same time.
// The owner's Automatic switch (engine_control.auto_mode) decides whether the heartbeat searches by itself.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { runCatchallStep, type StepResult } from './catchall-run';
import { emptyTally } from './catchall-calc';
import { topUpCatchall } from './catchall-topup';

const LOCK_KEY = 'search_lock';
const LOCK_MS = 90_000; // longer than a Vercel step can live, so a dead step frees itself
const FREE = '1970-01-01T00:00:00.000Z';

export async function runSearchOnce(opts: { manual?: boolean; budgetMs?: number } = {}): Promise<StepResult | { outcome: 'busy'; why: string; tally: ReturnType<typeof emptyTally> }> {
  const db = createAdminSupabase();
  // The timer calls every minute: when every phrase was used recently, stop here quietly so the live log is not filled with empty steps.
  if (!opts.manual) {
    const openers = () => db.from('sources').select('id', { count: 'exact', head: true }).eq('platform', 'catchall').eq('kind', 'query').in('status', ['winner', 'trial']);
    const cutoff = new Date(Date.now() - 3 * 3_600_000).toISOString();
    const [all, due] = await Promise.all([openers(), openers().or(`last_checked_at.is.null,last_checked_at.lt.${cutoff}`)]);
    // Feature 087: every phrase was used lately, so Groq may write new ones. If it does, they are due and the step goes on.
    const added = (all.count ?? 0) > 0 && due.count === 0 ? await topUpCatchall() : 0;
    if ((all.count ?? 0) > 0 && due.count === 0 && added === 0) return { outcome: 'resting', why: 'Every search phrase was used in the last 3 hours.', tally: emptyTally() };
  }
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
