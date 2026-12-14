// Feature 084a2 (owner decision 2026-12-14). The plain rules for how much the SEARCH engine may spend and when it rests. No database, no network.
// The daily number is a CAP, not a target: the engine spends only while it keeps finding new requests.
//  - A step that finds nothing new makes the engine rest for 4 hours, then it searches again (new posts and comments may have appeared).
//  - Credits not spent today are kept for tomorrow (the pot grows), up to a ceiling so one quiet week cannot empty the Firecrawl keys.
// Nothing in this file is used by the app yet (084b/084c use it).
import { searchesAffordable, SEARCH_COST, MAX_SEARCHES_PER_RUN } from './catchall-calc';

export const SEARCH_DAILY_CAP = 170; // owner said 131 or 170. Change here, or set SEARCH_DAILY_CAP in the environment (see searchDailyCap).
export const SEARCH_BANK_DAYS = 3; // the pot never holds more than this many days of the cap
export const PAUSE_HOURS = 4;
export const PAUSE_MS = PAUSE_HOURS * 3_600_000;
const DAY_MS = 86_400_000;
const LAGOS_OFFSET_MS = 3_600_000; // Port Harcourt is UTC+1 all year, so "a day" starts at 00:00 there

export type SearchBudget = {
  day: string; // YYYY-MM-DD in Port Harcourt time: the day the pot was last topped up
  pot: number; // credits the engine may still spend (today's cap plus what earlier days left)
  spentToday: number;
  pausedUntil: string | null; // ISO time; null when not resting
  why: string | null; // the reason shown to the owner
};

/** Reads the cap from the environment value. Missing, empty, zero, negative or junk means the default. */
export function searchDailyCap(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : SEARCH_DAILY_CAP;
}

/** The highest the pot may ever be. */
export const maxBank = (cap: number): number => cap * SEARCH_BANK_DAYS;

/** The calendar day in Port Harcourt time, as YYYY-MM-DD. */
export function dayKey(now: Date): string {
  return new Date(now.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);
}

/** A fresh budget for the first ever run: today's cap and nothing spent. */
export function newBudget(now: Date, cap: number): SearchBudget {
  return { day: dayKey(now), pot: cap, spentToday: 0, pausedUntil: null, why: null };
}

/** Starts a new day when the date has changed: the unspent pot carries over and the new day's cap is added on top (one cap for every day that passed), up to the ceiling. A new day also ends any rest. */
export function rollBudget(b: SearchBudget, now: Date, cap: number): SearchBudget {
  const today = dayKey(now);
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${b.day}T00:00:00Z`)) / DAY_MS);
  if (!Number.isFinite(days) || days <= 0) return b;
  return { day: today, pot: Math.min(maxBank(cap), b.pot + cap * days), spentToday: 0, pausedUntil: null, why: null };
}

export type Plan =
  | { go: true; searches: number; why: string }
  | { go: false; searches: 0; why: string; resumeAt: string | null };

/**
 * Should the engine search now, and how many searches may this step do?
 * `creditsReal` is what Firecrawl really has left for the search engine (the pot can never beat the real balance).
 */
export function planStep(b: SearchBudget, now: Date, creditsReal: number): Plan {
  if (b.pausedUntil && Date.parse(b.pausedUntil) > now.getTime()) {
    return { go: false, searches: 0, why: 'Resting: nothing new on the last search. It tries again after the rest.', resumeAt: b.pausedUntil };
  }
  const searches = searchesAffordable(Math.min(b.pot, Math.max(0, creditsReal)), SEARCH_COST, MAX_SEARCHES_PER_RUN);
  if (searches > 0) return { go: true, searches, why: `Searching (up to ${searches} searches, ${Math.floor(b.pot)} credits in the pot).` };
  if (b.pot < SEARCH_COST) return { go: false, searches: 0, why: 'Daily cap used. It carries on tomorrow.', resumeAt: null };
  return { go: false, searches: 0, why: 'Firecrawl has no credits to spare right now.', resumeAt: null };
}

/**
 * Books one finished step. `credits` is what it really cost, `newLeads` the new requests it saved (real and unclear, repeats and old posts not counted).
 * Nothing new means a rest of 4 hours. Something new means it may go straight on with the next step.
 */
export function afterStep(b: SearchBudget, now: Date, step: { credits: number; newLeads: number }): SearchBudget {
  const credits = Math.max(0, Math.floor(step.credits));
  const next: SearchBudget = { ...b, pot: Math.max(0, b.pot - credits), spentToday: b.spentToday + credits };
  if (step.newLeads <= 0) {
    next.pausedUntil = new Date(now.getTime() + PAUSE_MS).toISOString();
    next.why = `Nothing new found. Resting ${PAUSE_HOURS} hours, then it searches again.`;
  } else {
    next.pausedUntil = null;
    next.why = null;
  }
  return next;
}
