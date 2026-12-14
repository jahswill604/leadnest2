import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildPool } from './key-pool';
import { parseUsage, dailyAllowance, creditsLeftBySource, dailyCap, applyDailyCap, FALLBACK_PER_KEY, type KeyInfo } from './budget-calc';

// Feature 034. The day's allowance is worked out ONCE per UTC day from what every key really has left
// (GET /v2/team/credit-usage costs no credits). Spending is counted in public.credit_days.
// Feature 055. The owner can add extra credits for today (credit_allowance.bonus). Today's total is allowance + bonus.
// Feature 080 (owner decision 2026-12-13): the daily cap is ON again, and extra credits are for TODAY ONLY.
// Anything not used by the end of the UTC day is gone. Tomorrow starts from its own allowance (worked out from what the keys still hold).
// The old carry-over of unused extra credits was removed. The column credit_allowance.carry_bonus is no longer read.
// Feature 083b (owner decision 2026-12-14): the day's OWN allowance is capped at 50 credits (env DAILY_CREDIT_CAP changes it).
// The cap is applied every time the row is read, so a row stored earlier today is capped too. Extra credits (bonus) are not capped.
export type Source = 'websites' | 'social';
export type AllowanceRow = { allowance: number; bonus: number };
const db = () => createAdminSupabase();
const dayOf = (d: Date) => d.toISOString().slice(0, 10);

// Feature 080: the cap is back on. Set to true only to let every source search until Firecrawl itself refuses.
export const NO_DAILY_CAP = false;
const OPEN = 1_000_000_000;

/** 083b: the stored row is never changed; the cap is applied on the way out. */
const capped = (r: AllowanceRow): AllowanceRow => ({ allowance: applyDailyCap(r.allowance, dailyCap(process.env.DAILY_CREDIT_CAP)), bonus: r.bonus });

async function keyInfo(key: string): Promise<KeyInfo | null> {
  try {
    const res = await fetch('https://api.firecrawl.dev/v2/team/credit-usage', { headers: { Authorization: `Bearer ${key}` } });
    return res.ok ? parseUsage(await res.json()) : null;
  } catch {
    return null;
  }
}

async function readRow(day: string): Promise<AllowanceRow | undefined> {
  const { data } = await db().from('credit_allowance').select('allowance, bonus').eq('day', day).maybeSingle();
  if (typeof data?.allowance !== 'number') return undefined;
  return { allowance: data.allowance, bonus: Number(data.bonus ?? 0) };
}

/** Today's row (own allowance plus extra). The first caller of the day computes and stores it; everyone else reads it. The own allowance is capped (083b). */
export async function todaysRow(now = new Date()): Promise<AllowanceRow> {
  const day = dayOf(now);
  const have = await readRow(day);
  if (have) return capped(have);
  const pool = buildPool(process.env);
  const infos = (await Promise.all(pool.map((k) => keyInfo(k.key)))).filter((x): x is KeyInfo => x !== null);
  const base = infos.length ? dailyAllowance(infos, now) : pool.length * FALLBACK_PER_KEY;
  await db()
    .from('credit_allowance')
    .upsert({ day, allowance: base, detail: { keys: pool.length, answered: infos.length } }, { onConflict: 'day', ignoreDuplicates: true });
  return capped((await readRow(day)) ?? { allowance: base, bonus: 0 });
}

/** What may be spent today in total: the day's own allowance plus any extra the owner added today. */
export async function todaysAllowance(now = new Date()): Promise<number> {
  const r = await todaysRow(now);
  return r.allowance + r.bonus;
}

/** What is left today, in total and per source. `allowance` is the total (own + extra); `base` and `bonus` are its parts. */
export async function budgetLeft(now = new Date()) {
  const row = await todaysRow(now);
  const allowance = row.allowance + row.bonus;
  const { data } = await db().from('credit_days').select('source, credits').eq('day', dayOf(now));
  const spent = { websites: 0, social: 0 };
  for (const r of (data ?? []) as { source: string; credits: number }[]) {
    if (r.source === 'websites') spent.websites += Number(r.credits);
    else if (r.source === 'social') spent.social += Number(r.credits);
  }
  const split = creditsLeftBySource(allowance, spent);
  return { allowance, base: row.allowance, bonus: row.bonus, spent, ...(NO_DAILY_CAP ? { websites: OPEN, social: OPEN } : split) };
}

export async function creditsLeft(source: Source, now = new Date()): Promise<number> {
  return (await budgetLeft(now))[source];
}

/** Adds extra credits for today only. Returns the extra total for today. Throws when the database refuses. */
export async function addBonus(n: number, now = new Date()): Promise<number> {
  const row = await todaysRow(now); // makes sure today's row exists
  const { data, error } = await db().rpc('add_bonus', { p_day: dayOf(now), p_n: Math.round(n) });
  if (error) throw new Error(error.message);
  return typeof data === 'number' ? data : row.bonus + Math.round(n);
}

/** Count credits spent. Never throws: losing a count must not stop a scrape. */
export async function recordCredits(source: Source, n: number) {
  const { error } = await db().rpc('add_credits', { p_day: dayOf(new Date()), p_source: source, p_n: Math.round(n) });
  if (error) console.error('credit count failed', error.message);
}
