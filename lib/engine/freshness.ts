import { ageInDays, MAX_AGE_DAYS } from './score';

// Feature 048: from 2026-12-13 only recent posts become leads. Owner decision (2026-12-12): that window was 24 hours.
// Feature 069 had widened it to 7 days; the owner chose 24 hours again. Change the window in ONE place, FRESH_WINDOW_HOURS:
// the X date slices (x-window.ts) read it through freshDays, so a shorter window never spends credits on dates that would be rejected.
// Feature 084a5 (owner, 2026-12-14): the window is now 72 hours (3 days) for everything: X, Market Square, the other platforms and the search engine.
// The same screening still applies. A post already stored is never saved twice.
// Before 2026-12-13 the old 28 day rule applies (today only). Leads already stored keep their own 28 day life.
// An engine may still pass a window of its own to staleReason (the optional third argument).
export const FRESH_ONLY_FROM_MS = Date.parse('2026-12-13T00:00:00Z');
export const FRESH_WINDOW_HOURS = 72;

/** How many whole days back a post may be dated right now. Used to keep search date slices inside the rule. */
export function freshDays(now: Date): number {
  return now.getTime() >= FRESH_ONLY_FROM_MS ? Math.max(1, Math.ceil(FRESH_WINDOW_HOURS / 24)) : MAX_AGE_DAYS;
}

/** A reason to reject a post for its age, or null when it is fresh enough. `windowHours` is only for an engine with its own window. */
export function staleReason(postedAt: string, now: Date, windowHours: number = FRESH_WINDOW_HOURS): string | null {
  if (now.getTime() >= FRESH_ONLY_FROM_MS) {
    const ageMs = now.getTime() - new Date(postedAt).getTime();
    return ageMs > windowHours * 3_600_000 ? `older than ${windowHours} hours` : null;
  }
  return ageInDays(postedAt, now) > MAX_AGE_DAYS ? 'older than 28 days' : null;
}
