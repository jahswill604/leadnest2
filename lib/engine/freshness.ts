import { ageInDays, MAX_AGE_DAYS } from './score';

// Feature 048: from 2026-12-13 only posts from the last 24 hours become leads (owner decision, 2026-12-12).
// Before that date the old 28 day rule applies. A rolling 24 hours, not a calendar day, so a daily research
// loses nothing between two runs. Leads already stored keep their own 28 day life.
export const FRESH_ONLY_FROM_MS = Date.parse('2026-12-13T00:00:00Z');
export const FRESH_WINDOW_HOURS = 24;

/** A reason to reject a post for its age, or null when it is fresh enough. */
export function staleReason(postedAt: string, now: Date): string | null {
  if (now.getTime() >= FRESH_ONLY_FROM_MS) {
    const ageMs = now.getTime() - new Date(postedAt).getTime();
    return ageMs > FRESH_WINDOW_HOURS * 3_600_000 ? `older than ${FRESH_WINDOW_HOURS} hours` : null;
  }
  return ageInDays(postedAt, now) > MAX_AGE_DAYS ? 'older than 28 days' : null;
}
