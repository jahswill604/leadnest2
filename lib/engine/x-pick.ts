// Feature 060: which X queries run next. About 80% of the searches go to winners (recent winners first, so a winner that
// stopped finding leads sinks), about 20% to new queries still in their trial. Dormant (legacy) and retired queries never run.
// 061: when fewer queries are due than a round needs, topUpQueries writes more (from the winners) so the engine keeps trying
// until the day's credits are used up. Trials are only the strict "phrase" "city" format and retire after 3 empty tries.
import type { createAdminSupabase } from '@/lib/supabase/admin';
import { trialSlots, type Status } from './x-cycle-calc';
import { topUpQueries } from './x-topup';

type Db = ReturnType<typeof createAdminSupabase>;
export type DueQuery = { url: string; niche: string | null; leads_found: number | null; status: Status | null; tries: number | null };
const COLS = 'url, niche, leads_found, status, tries';

async function pick(db: Db, cutoffIso: string, size: number): Promise<DueQuery[]> {
  const due = `last_checked_at.is.null,last_checked_at.lt.${cutoffIso}`;
  const base = () => db.from('sources').select(COLS).eq('platform', 'x').eq('kind', 'query').or(due).limit(size);
  const [w, t] = await Promise.all([
    base().eq('status', 'winner').order('last_found_at', { ascending: false, nullsFirst: false }).order('last_checked_at', { ascending: true, nullsFirst: true }),
    base().eq('status', 'trial').order('last_checked_at', { ascending: true, nullsFirst: true }).order('generated_at', { ascending: true, nullsFirst: true }),
  ]);
  const err = w.error ?? t.error;
  if (err) throw new Error(`X query states could not be read (${err.message}). Apply migration 20261212190000_x_weekly_cycle.sql in Supabase.`);
  const winners = (w.data ?? []) as DueQuery[];
  const trials = (t.data ?? []) as DueQuery[];
  const n = trialSlots(size, winners.length, trials.length);
  return [...winners.slice(0, size - n), ...trials.slice(0, n)];
}

export async function pickDue(db: Db, cutoffIso: string, size: number): Promise<DueQuery[]> {
  const first = await pick(db, cutoffIso, size);
  if (first.length >= size) return first;
  const added = await topUpQueries();
  return added > 0 ? pick(db, cutoffIso, size) : first;
}
