// Feature 060: the plain rules of the X weekly cycle. No database, no network, so every rule is tested.
export const TRIES = 3; // a new query gets this many searches before it is retired
export const WEEK_MS = 7 * 86_400_000;
export const START_PER_NICHE = 30; // the first (start-up) batch
export const WEEKLY_PER_NICHE = 20;
export const TRIAL_SHARE = 0.2; // about 20% of the searches go to new queries, 80% to winners

export type Status = 'trial' | 'winner' | 'retired' | 'legacy';

/** Status after one successful search. A winner stays a winner (it only sinks in the order when it stops finding leads). */
export function nextStatus(status: Status, tries: number, found: number): { status: Status; tries: number } {
  const t = tries + 1;
  if (status === 'winner') return { status, tries: t };
  if (found > 0) return { status: 'winner', tries: t };
  return { status: t >= TRIES ? 'retired' : 'trial', tries: t };
}

/** How many of `size` search slots go to new queries. At least one when any trial exists; winners get the rest. */
export function trialSlots(size: number, winners: number, trials: number): number {
  if (trials <= 0) return 0;
  if (winners <= 0) return Math.min(size, trials);
  const want = Math.max(1, Math.round(size * TRIAL_SHARE));
  const n = Math.min(want, trials);
  return Math.min(size, Math.max(n, size - winners)); // when winners run short, trials fill the gap
}

export const cycleDue = (lastRun: string | null, now = new Date()): boolean =>
  !lastRun || now.getTime() - new Date(lastRun).getTime() >= WEEK_MS;

const norm = (q: string) => q.toLowerCase().replace(/\s+/g, ' ').trim();
const PLACE = /port\s?harcourt|rivers state/i;

/** The city spellings that found real leads. Every generated query is built with these, never with neighbourhood names. */
export const CITY_FORMS = ['Port Harcourt', 'Portharcourt'];

// Feature 074 (owner decision): only short searches. The database trigger block_long_query holds the same rule.
export const MAX_ASK_WORDS = 4;
const UNFINISHED = /(^|\s)(a|an|the|reliable|good|trusted)$/i;
export const isShortAsk = (p: string): boolean => p.split(/\s+/).length <= MAX_ASK_WORDS && !UNFINISHED.test(p);

/**
 * Strict builder (the format that found real leads: two quoted parts, ask phrase + city). The AI writes only the short ask
 * phrases; the code builds the queries, so the format cannot drift. A phrase is kept only if it is 1 to 4 plain words
 * (letters, apostrophe, comma, question mark, hyphen), is not unfinished and names no place.
 */
export function phraseToQueries(raw: string[]): string[] {
  const out: string[] = [];
  for (const r of raw) {
    const p = String(r).replace(/["\u201c\u201d]/g, '').replace(/\s+/g, ' ').trim();
    if (p.length < 3 || p.length > 40 || !isShortAsk(p) || !/^[A-Za-z' ,?-]+$/.test(p) || PLACE.test(p)) continue;
    for (const c of CITY_FORMS) out.push(`"${p}" "${c}"`);
  }
  return out;
}

/**
 * Clean step: keep a generated query only if it is new. `stored` holds every query already in `sources`,
 * retired ones included, so a retired query is never generated again. Also drops queries that are too long, carry
 * odd characters, or do not name the place (a query without the place returns posts from all of Nigeria).
 */
export function cleanCandidates(raw: string[], stored: Set<string>, limit: number): string[] {
  const seen = new Set(stored);
  const out: string[] = [];
  for (const r of raw) {
    const q = String(r).replace(/\s+/g, ' ').trim();
    const k = norm(q);
    if (q.length < 8 || q.length > 110 || /[<>{}\\\n]/.test(q) || !PLACE.test(q) || seen.has(k)) continue;
    seen.add(k);
    out.push(q);
    if (out.length >= limit) break;
  }
  return out;
}

/** Reads the model's answer: {"queries":["...", ...]}. Anything else gives an empty list. */
export function parseGenerated(text: string | null | undefined): string[] {
  const json = text?.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return [];
  try {
    const v = (JSON.parse(json) as { queries?: unknown }).queries;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export const queryKey = norm;
