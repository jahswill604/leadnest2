import { ageInDays, MAX_AGE_DAYS } from './score';

// Feature 048: from 2026-12-13 only recent posts become leads. Feature 069: 24 hours became 7 days. The searches return a small
// sample of posts, not every post, so a 24 hour window threw away almost every real request that was found.
// Before that date the old 28 day rule applies. Leads already stored keep their own 28 day life.
export const FRESH_ONLY_FROM_MS = Date.parse('2026-12-13T00:00:00Z');
export const FRESH_WINDOW_HOURS = 168;

/** A reason to reject a post for its age, or null when it is fresh enough. */
export function staleReason(postedAt: string, now: Date): string | null {
  if (now.getTime() >= FRESH_ONLY_FROM_MS) {
    const ageMs = now.getTime() - new Date(postedAt).getTime();
    return ageMs > FRESH_WINDOW_HOURS * 3_600_000 ? 'older than 7 days' : null;
  }
  return ageInDays(postedAt, now) > MAX_AGE_DAYS ? 'older than 28 days' : null;
}
