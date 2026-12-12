import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildPool, usableKeys, type PoolKey } from './key-pool';
import { isPaused, setPaused } from './control';
import { logEvent } from './events';

// A spent key is tried again after a day. A refused call costs no credits, and free plans reset on each account's own date.
const RETRY_AFTER_MS = 24 * 3_600_000;
const db = () => createAdminSupabase();

/** The whole pool and the keys worth trying now. State lives in public.firecrawl_keys (fingerprints only, never keys). */
export async function keysToTry(): Promise<{ pool: PoolKey[]; usable: PoolKey[] }> {
  const pool = buildPool(process.env);
  if (!pool.length) throw new Error('No Firecrawl key set. Add FIRECRAWL_API_KEYS (or FIRECRAWL_API_KEY) in Vercel.');
  const { data } = await db().from('firecrawl_keys').select('fp, exhausted_at').in('fp', pool.map((k) => k.fp));
  const spent = new Map<string, string | null>();
  for (const r of (data ?? []) as { fp: string; exhausted_at: string | null }[]) spent.set(r.fp, r.exhausted_at);
  return { pool, usable: usableKeys(pool, spent, Date.now(), RETRY_AFTER_MS) };
}

export async function markSpent(k: PoolKey) {
  const now = new Date().toISOString();
  await db().from('firecrawl_keys').upsert({ fp: k.fp, slot: k.slot, exhausted_at: now, updated_at: now }, { onConflict: 'fp' });
}

/** Every key is spent: pause the engine once, with the reason, and alert the owner (rule 22a: no 12-hour rule). */
export async function pauseAllSpent(total: number) {
  if (await isPaused()) return;
  const msg = `Firecrawl credits used up on all ${total} key(s). Add a key or wait for the reset, then press Resume on /admin.`;
  await setPaused(true, msg);
  await logEvent('alarm', msg);
}
