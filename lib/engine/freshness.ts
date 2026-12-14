import { ageInDays, MAX_AGE_DAYS } from './score';

// Feature 048: from 2026-12-13 only recent posts become leads. Owner decision (2026-12-12): that window is 24 hours.
// Feature 069 had widened it to 7 days; the owner chose 24 hours again. Change the window in ONE place, FRESH_WINDOW_HOURS:
// the X date slices (x-window.ts) read it through freshDays, so a shorter window never spends credits on dates that would be rejected.
// Before 2026-12-13 the old 28 day rule applies (today only). Leads already stored keep their own 28 day life.
// Feature 084a4 (owner, 2026-12-14): one engine may use a wider window of its own (the search engine keeps 72 hours). Every other caller leaves it out and keeps 24 hours.
export const FRESH_ONLY_FROM_MS = Date.parse('2026-12-13T00:00:00Z');
export const FRESH_WINDOW_HOURS = 24;

/** How many whole days back a post may be dated right now. Used to keep search date slices inside the rule. */
export function freshDays(now: Date): number {
  return now.getTime() >= FRESH_ONLY_FROM_MS ? Math.max(1, Math.ceil(FRESH_WINDOW_HOURS / 24)) : MAX_AGE_DAYS;
}

/** A reason to reject a post for its age, or null when it is fresh enough. `windowHours` is only for an engine with its own wider window. */
export function staleReason(postedAt: string, now: Date, windowHours: number = FRESH_WINDOW_HOURS): string | null {
  if (now.getTime() >= FRESH_ONLY_FROM_MS) {
    const ageMs = now.getTime() - new Date(postedAt).getTime();
    return ageMs > windowHours * 3_600_000 ? `older than ${windowHours} hours` : null;
  }
  return ageInDays(postedAt, now) > MAX_AGE_DAYS ? 'older than 28 days' : null;
}
