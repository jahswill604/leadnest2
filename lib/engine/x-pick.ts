// Feature 060: which X queries run next. About 80% of the searches go to winners (recent winners first, so a winner that
// stopped finding leads sinks), about 20% to new queries still in their trial. Dormant (legacy) and retired queries never run.
// 061: new queries are CAPPED at that 20% even when no winner is due, so empty trials cannot use up all the credits of a round.
import type { createAdminSupabase } from '@/lib/supabase/admin';
import { trialSlots, TRIAL_SHARE, type Status } from './x-cycle-calc';

type Db = ReturnType<typeof createAdminSupabase>;
export type DueQuery = { url: string; niche: string | null; leads_found: number | null; status: Status | null; tries: number | null };
const COLS = 'url, niche, leads_found, status, tries';

export async function pickDue(db: Db, cutoffIso: string, size: number): Promise<DueQuery[]> {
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
  const cap = Math.max(1, Math.round(size * TRIAL_SHARE));
  const n = Math.min(cap, trialSlots(size, winners.length, trials.length));
  return [...winners.slice(0, size - n), ...trials.slice(0, n)];
}
