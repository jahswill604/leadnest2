import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildPool } from './key-pool';
import { parseUsage, dailyAllowance, creditsLeftBySource, unusedBonus, FALLBACK_PER_KEY, type KeyInfo } from './budget-calc';

// Feature 034. The day's allowance is worked out ONCE per UTC day from what every key really has left
// (GET /v2/team/credit-usage costs no credits). Spending is counted in public.credit_days.
// Feature 055. The owner can add extra credits for today (credit_allowance.bonus). Today's total is allowance + bonus.
// Extra credits that were NOT used are added to the next day's allowance (unless carry_bonus is switched off).
export type Source = 'websites' | 'social';
export type AllowanceRow = { allowance: number; bonus: number; carry_bonus: boolean };
const db = () => createAdminSupabase();
const dayOf = (d: Date) => d.toISOString().slice(0, 10);

// Owner decision 2026-12-12: NO daily credit cap. Every source may search until Firecrawl itself refuses (all keys used up, which
// the key pool already handles). Spending is still counted so the dashboard shows it. Set to false to bring the daily allowance back.
export const NO_DAILY_CAP = true;
const OPEN = 1_000_000_000;

async function keyInfo(key: string): Promise<KeyInfo | null> {
  try {
    const res = await fetch('https://api.firecrawl.dev/v2/team/credit-usage', { headers: { Authorization: `Bearer ${key}` } });
    return res.ok ? parseUsage(await res.json()) : null;
  } catch {
    return null;
  }
}

async function readRow(day: string): Promise<AllowanceRow | undefined> {
  const { data } = await db().from('credit_allowance').select('allowance, bonus, carry_bonus').eq('day', day).maybeSingle();
  if (typeof data?.allowance !== 'number') return undefined;
  return { allowance: data.allowance, bonus: Number(data.bonus ?? 0), carry_bonus: data.carry_bonus !== false };
}

/** Yesterday's extra credits that were not used, or 0 when there were none or the owner switched carrying off. */
async function carriedIn(now: Date): Promise<number> {
  const y = dayOf(new Date(now.getTime() - 86_400_000));
  const row = await readRow(y);
  if (!row || !row.carry_bonus || row.bonus <= 0) return 0;
  const { data } = await db().from('credit_days').select('credits').eq('day', y);
  const spent = (data ?? []).reduce((n, r: { credits: number }) => n + Number(r.credits), 0);
  return unusedBonus(row, spent);
}

/** Today's row (own allowance plus extra). The first caller of the day computes and stores it; everyone else reads it. */
export async function todaysRow(now = new Date()): Promise<AllowanceRow> {
  const day = dayOf(now);
  const have = await readRow(day);
  if (have) return have;
  const pool = buildPool(process.env);
  const infos = (await Promise.all(pool.map((k) => keyInfo(k.key)))).filter((x): x is KeyInfo => x !== null);
  const carried = await carriedIn(now);
  const base = infos.length ? dailyAllowance(infos, now) : pool.length * FALLBACK_PER_KEY;
  await db()
    .from('credit_allowance')
    .upsert({ day, allowance: base + carried, detail: { keys: pool.length, answered: infos.length, carried } }, { onConflict: 'day', ignoreDuplicates: true });
  return (await readRow(day)) ?? { allowance: base + carried, bonus: 0, carry_bonus: true };
}

/** What may be spent today in total: the day's own allowance plus any extra the owner added. */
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
  return { allowance, base: row.allowance, bonus: row.bonus, carry: row.carry_bonus, spent, ...(NO_DAILY_CAP ? { websites: OPEN, social: OPEN } : split) };
}

export async function creditsLeft(source: Source, now = new Date()): Promise<number> {
  return (await budgetLeft(now))[source];
}

/** Adds extra credits for today. Returns the extra total for today. Throws when the database refuses. */
export async function addBonus(n: number, now = new Date()): Promise<number> {
  const row = await todaysRow(now); // makes sure today's row exists
  const { data, error } = await db().rpc('add_bonus', { p_day: dayOf(now), p_n: Math.round(n) });
  if (error) throw new Error(error.message);
  return typeof data === 'number' ? data : row.bonus + Math.round(n);
}

/** Owner choice: carry today's unused extra into tomorrow (true, the default) or do not (false). */
export async function setCarry(on: boolean, now = new Date()) {
  await todaysRow(now);
  const { error } = await db().from('credit_allowance').update({ carry_bonus: on }).eq('day', dayOf(now));
  if (error) throw new Error(error.message);
}

/** Count credits spent. Never throws: losing a count must not stop a scrape. */
export async function recordCredits(source: Source, n: number) {
  const { error } = await db().rpc('add_credits', { p_day: dayOf(new Date()), p_source: source, p_n: Math.round(n) });
  if (error) console.error('credit count failed', error.message);
}
