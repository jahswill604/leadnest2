// Feature 084c. Books one finished search step. No database, no network.
// The engine rests 4 hours only when a whole round found nothing new: not after a step that ran no search,
// and not while other openers are still waiting for their turn.
import { afterStep, type SearchBudget } from './catchall-budget-calc';

export function bookStep(b: SearchBudget, now: Date, s: { searched: number; credits: number; newLeads: number; stillDue: number }): SearchBudget {
  if (s.searched <= 0) return b;
  const next = afterStep(b, now, s);
  if (s.newLeads <= 0 && s.stillDue > 0) return { ...next, pausedUntil: null, why: null };
  return next;
}
