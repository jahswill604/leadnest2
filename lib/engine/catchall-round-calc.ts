// Feature 089. The plain rules of a SEARCH ROUND: keep searching, and keep asking Groq for new phrases, until a stretch of searches finds nothing new.
// This is how the Firecrawl agent works: search, read what came back, try a new angle when a search dries up, stop when nothing new turns up.
// A round: every phrase is searched once. When the phrases run low, Groq writes more (told what the results sounded like). The round ends after
// DRY_LIMIT searches in a row with no new request, or when no new phrase can be found. Then the engine rests, and a new round starts.
// No database, no network, so every rule is tested. Used by catchall-run.ts. The round is saved in engine_kv under ROUND_KEY.

export const ROUND_KEY = 'search_round';
export const DRY_LIMIT = 6; // searches in a row with no new request (real or unclear): the round is over
export const MAX_TOPUPS_PER_ROUND = 8; // Groq is asked at most this many times in one round
export const READY_MIN = 4; // when fewer phrases than this are waiting, Groq writes more
export const MAX_ROUND_HOURS = 12; // a round that is still open after this long is closed and a new one starts
export const MAX_LEARNED = 10; // how many result wordings are kept to show Groq

export type Round = { startedAt: string; searched: number; dry: number; topUps: number; over: boolean; why: string | null; learned: string[] };

export const newRound = (now: Date): Round => ({ startedAt: now.toISOString(), searched: 0, dry: 0, topUps: 0, over: false, why: null, learned: [] });

/** Reads the saved round. Anything missing or broken gives null (the runner then starts a new round). */
export function parseRound(raw: unknown): Round | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.startedAt !== 'string' || Number.isNaN(Date.parse(r.startedAt))) return null;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const learned = (Array.isArray(r.learned) ? r.learned : []).filter((x): x is string => typeof x === 'string').slice(-MAX_LEARNED);
  return { startedAt: r.startedAt, searched: n(r.searched), dry: n(r.dry), topUps: n(r.topUps), over: r.over === true, why: typeof r.why === 'string' ? r.why : null, learned };
}

/** True when a round has been open too long (a stuck round must not block the engine). */
export const roundStale = (r: Round, now: Date): boolean => now.getTime() - Date.parse(r.startedAt) > MAX_ROUND_HOURS * 3_600_000;

export const endRound = (r: Round, why: string): Round => ({ ...r, over: true, why });

/** Books one finished search. `newLeads` is what it saved (real plus unclear). Any new request clears the dry count; DRY_LIMIT dry searches in a row end the round. */
export function afterSearch(r: Round, newLeads: number): Round {
  const dry = newLeads > 0 ? 0 : r.dry + 1;
  const next: Round = { ...r, searched: r.searched + 1, dry };
  return dry >= DRY_LIMIT ? endRound(next, `${DRY_LIMIT} searches in a row found nothing new`) : next;
}

/** True when Groq should write more phrases now: the round is open, fewer phrases than `min` are waiting, and Groq has not been asked too often this round. */
export const needsTopUp = (r: Round, ready: number, min = READY_MIN): boolean => !r.over && ready < min && r.topUps < MAX_TOPUPS_PER_ROUND;

/** A result's wording made safe to show Groq: no links, handles or phone numbers, one line, at most 120 characters. */
export function wordsOf(text: string): string {
  return text.replace(/https?:\/\/\S+/g, '').replace(/@\w+/g, '').replace(/\+?\d[\d\s-]{6,}\d/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
}

/** Remembers how the results word their requests (newest last, no repeats), so Groq can write phrases in the same voice. */
export function addLearned(r: Round, texts: string[]): Round {
  const seen = new Set(r.learned);
  const add: string[] = [];
  for (const t of texts) {
    const w = wordsOf(t);
    if (w.length >= 20 && !seen.has(w)) { seen.add(w); add.push(w); }
  }
  return add.length ? { ...r, learned: [...r.learned, ...add].slice(-MAX_LEARNED) } : r;
}
