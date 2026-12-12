import { buildPool, usableKeys } from '@/lib/engine/key-pool';
import { createAdminSupabase } from '@/lib/supabase/admin';

// Feature 046: what the server knows about the Firecrawl keys. Key values never leave the server; only the short fingerprint is shown.
const RETRY_AFTER_MS = 24 * 3_600_000; // same rule as lib/engine/key-state.ts

export type KeyRow = { slot: number; fp: string; spentAt: string | null; ready: boolean };
export type Credits = { remaining: number | null; periodEnd: string | null };

/** Counts and spent flags only. Reads the Vercel variable and the database, makes no network call to Firecrawl. */
export async function poolSummary(): Promise<{ keys: KeyRow[]; ready: number }> {
  const pool = buildPool(process.env);
  const spent = new Map<string, string | null>();
  if (pool.length) {
    const { data } = await createAdminSupabase().from('firecrawl_keys').select('fp, exhausted_at').in('fp', pool.map((k) => k.fp));
    for (const r of (data ?? []) as { fp: string; exhausted_at: string | null }[]) spent.set(r.fp, r.exhausted_at);
  }
  const usable = new Set(usableKeys(pool, spent, Date.now(), RETRY_AFTER_MS).map((k) => k.fp));
  const keys = pool.map((k) => ({ slot: k.slot, fp: k.fp, spentAt: spent.get(k.fp) ?? null, ready: usable.has(k.fp) }));
  return { keys, ready: keys.filter((k) => k.ready).length };
}

/** Asks Firecrawl what is left on one key. Costs no credits. Returns nulls when the check fails. */
export async function checkCredits(slot: number): Promise<Credits> {
  const key = buildPool(process.env)[slot]?.key;
  if (!key) return { remaining: null, periodEnd: null };
  try {
    const res = await fetch('https://api.firecrawl.dev/v2/team/credit-usage', {
      headers: { Authorization: `Bearer ${key}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error('credit check failed with status', res.status);
      return { remaining: null, periodEnd: null };
    }
    const d = (await res.json())?.data;
    return {
      remaining: typeof d?.remainingCredits === 'number' ? d.remainingCredits : null,
      periodEnd: typeof d?.billingPeriodEnd === 'string' ? d.billingPeriodEnd : null,
    };
  } catch (e) {
    console.error('credit check failed', e instanceof Error ? e.message : e);
    return { remaining: null, periodEnd: null };
  }
}
