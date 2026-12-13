import { ageInDays, MAX_AGE_DAYS } from './score';

// Feature 048: from 2026-12-13 only recent posts become leads. Owner decision (2026-12-13): that window is 7 days.
// (It was 24 hours from 2026-12-12; feature 069 had used 7 days before that.) Every search run now looks back 7 days in one call,
// and posts already stored are skipped by the unique key (platform + post id), so a daily rerun only adds new posts.
// Change the window in ONE place, FRESH_WINDOW_HOURS: the X date range (x-window.ts) reads it through freshDays,
// so a shorter window never spends credits on dates that would be rejected.
// Before 2026-12-13 the old 28 day rule applies (today only). Leads already stored keep their own 28 day life.
export const FRESH_ONLY_FROM_MS = Date.parse('2026-12-13T00:00:00Z');
export const FRESH_WINDOW_HOURS = 168;

/** How many whole days back a post may be dated right now. Used to keep search date ranges inside the rule. */
export function freshDays(now: Date): number {
  return now.getTime() >= FRESH_ONLY_FROM_MS ? Math.max(1, Math.ceil(FRESH_WINDOW_HOURS / 24)) : MAX_AGE_DAYS;
}

/** A reason to reject a post for its age, or null when it is fresh enough. */
export function staleReason(postedAt: string, now: Date): string | null {
  if (now.getTime() >= FRESH_ONLY_FROM_MS) {
    const ageMs = now.getTime() - new Date(postedAt).getTime();
    return ageMs > FRESH_WINDOW_HOURS * 3_600_000 ? `older than ${FRESH_WINDOW_HOURS} hours` : null;
  }
  return ageInDays(postedAt, now) > MAX_AGE_DAYS ? 'older than 28 days' : null;
}
