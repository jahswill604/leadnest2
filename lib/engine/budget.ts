import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildPool } from './key-pool';
import { parseUsage, dailyAllowance, creditsLeftBySource, FALLBACK_PER_KEY, type KeyInfo } from './budget-calc';

// Feature 034. The day's allowance is worked out ONCE per UTC day from what every key really has left
// (GET /v2/team/credit-usage costs no credits). Spending is counted in public.credit_days.
export type Source = 'websites' | 'social';
const db = () => createAdminSupabase();
const dayOf = (d: Date) => d.toISOString().slice(0, 10);

async function keyInfo(key: string): Promise<KeyInfo | null> {
  try {
    const res = await fetch('https://api.firecrawl.dev/v2/team/credit-usage', { headers: { Authorization: `Bearer ${key}` } });
    return res.ok ? parseUsage(await res.json()) : null;
  } catch {
    return null;
  }
}

/** Today's allowance. The first caller of the day computes and stores it; everyone else reads it. */
export async function todaysAllowance(now = new Date()): Promise<number> {
  const day = dayOf(now);
  const read = async (): Promise<number | undefined> => {
    const { data } = await db().from('credit_allowance').select('allowance').eq('day', day).maybeSingle();
    return typeof data?.allowance === 'number' ? data.allowance : undefined;
  };
  const have = await read();
  if (have !== undefined) return have;
  const pool = buildPool(process.env);
  const infos = (await Promise.all(pool.map((k) => keyInfo(k.key)))).filter((x): x is KeyInfo => x !== null);
  const allowance = infos.length ? dailyAllowance(infos, now) : pool.length * FALLBACK_PER_KEY;
  await db()
    .from('credit_allowance')
    .upsert({ day, allowance, detail: { keys: pool.length, answered: infos.length } }, { onConflict: 'day', ignoreDuplicates: true });
  return (await read()) ?? allowance;
}

/** What is left today, in total and per source. */
export async function budgetLeft(now = new Date()) {
  const allowance = await todaysAllowance(now);
  const { data } = await db().from('credit_days').select('source, credits').eq('day', dayOf(now));
  const spent = { websites: 0, social: 0 };
  for (const r of (data ?? []) as { source: string; credits: number }[]) {
    if (r.source === 'websites') spent.websites += Number(r.credits);
    else if (r.source === 'social') spent.social += Number(r.credits);
  }
  return { allowance, spent, ...creditsLeftBySource(allowance, spent) };
}

export async function creditsLeft(source: Source, now = new Date()): Promise<number> {
  return (await budgetLeft(now))[source];
}

/** Count credits spent. Never throws: losing a count must not stop a scrape. */
export async function recordCredits(source: Source, n: number) {
  const { error } = await db().rpc('add_credits', { p_day: dayOf(new Date()), p_source: source, p_n: Math.round(n) });
  if (error) console.error('credit count failed', error.message);
}
