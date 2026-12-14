// Feature 084a. The plain rules of the new daily SEARCH engine (the design in LeadNest Handoff 76). No database, no network, so every rule is tested.
// One short opener per search plus "Port Harcourt", no site: part (the catch-all), with the platforms that already have their own daily check left out.
// Every result is sorted into ask (a real request or maybe one, goes on to the intent check) or noise (counted, never shown as a lead).
// Used by catchall-run.ts.
import { phraseToQueries, trialSlots } from './x-cycle-calc';

export const CITY = 'Port Harcourt';
export const SEARCH_COST = 2; // about 2 credits per 10 results; a search with no results costs 0
export const RESULT_LIMIT = 30; // a bigger limit costs nothing extra and finds no more (Handoff 76), 30 is plenty
// Owner decision 2026-12-14: this engine looks at the last 3 days, so a request that was posted earlier but not saved yet is still picked up.
// Repeats are never saved twice (the runner skips every address already in `leads` or `rejected_items`).
// The whole app now uses 72 hours too (084a5); this engine still passes SEARCH_WINDOW_HOURS itself.
export const RECENT_FILTER = 'qdr:d3'; // Google style "past 3 days". It leaks some old posts, so the age is checked again below
export const RECENT_DAYS = 3;
export const SEARCH_WINDOW_HOURS = RECENT_DAYS * 24; // 72
export const MAX_SEARCHES_PER_RUN = 10;
// Platforms that have their own daily check. The catch-all leaves them out so its searches reach TikTok, LinkedIn, Reddit, Instagram, Threads and new sites.
export const DAILY_PLATFORMS = ['facebook.com', 'x.com', 'nairaland.com'];

/** Where the openers come from on day one. `proven` openers really found requests in the 2026-12-14 tests; the others have to earn their place. */
export const SEED_OPENERS: { phrase: string; proven: boolean }[] = [
  { phrase: 'who knows', proven: true },
  { phrase: 'please recommend', proven: true },
  { phrase: 'abeg who fit', proven: false },
  { phrase: 'anyone who can', proven: false },
  { phrase: 'where can I get', proven: false },
  { phrase: 'I need', proven: false },
  { phrase: 'looking for', proven: false },
  { phrase: 'anyone know', proven: false },
];

export const OPENER_PREFIX = 'catchall:query:';

/** The strict query for one opener: "opener" "Port Harcourt". Null when the opener breaks the short-ask rules. */
export function queryFor(opener: string): string | null {
  return phraseToQueries([opener])[0] ?? null;
}

/** The text really sent to Firecrawl: the query plus one -site: part for every platform that has its own daily check. */
export function searchText(query: string, leaveOut: string[] = DAILY_PLATFORMS): string {
  return [query, ...leaveOut.map((d) => `-site:${d}`)].join(' ');
}

/** The rows that put the starting openers into `sources` (platform 'catchall'). Proven ones start as winners, the rest as trials. */
export function seedRows(at: string) {
  const rows: { url: string; platform: string; kind: 'query'; niche: string; status: 'winner' | 'trial'; tries: number; origin: string; generated_at: string }[] = [];
  for (const s of SEED_OPENERS) {
    const q = queryFor(s.phrase);
    if (!q) continue;
    rows.push({ url: `${OPENER_PREFIX}${q}`, platform: 'catchall', kind: 'query', niche: 'Openers', status: s.proven ? 'winner' : 'trial', tries: 0, origin: 'seed', generated_at: at });
  }
  return rows;
}

export type OpenerRow = { url: string; status: 'trial' | 'winner' | 'retired' | 'legacy'; lastCheckedAt: string | null; lastFoundAt: string | null };

/** Which openers to search now: winners first (about 80%), new ones about 20%, never retired ones, never one checked since the cutoff. */
export function nextOpeners(rows: OpenerRow[], size: number, cutoffIso: string): OpenerRow[] {
  const due = rows.filter((r) => (r.status === 'winner' || r.status === 'trial') && (!r.lastCheckedAt || r.lastCheckedAt < cutoffIso));
  const winners = due.filter((r) => r.status === 'winner').sort((a, b) => (b.lastFoundAt ?? '').localeCompare(a.lastFoundAt ?? ''));
  const trials = due.filter((r) => r.status === 'trial').sort((a, b) => (a.lastCheckedAt ?? '').localeCompare(b.lastCheckedAt ?? ''));
  const n = size <= 1 && winners.length ? 0 : trialSlots(size, winners.length, trials.length); // a single slot goes to a winner
  return [...winners.slice(0, Math.max(0, size - n)), ...trials.slice(0, n)].slice(0, size);
}

/** Feature 086. When the owner presses the button and nothing is due, the phrases that were searched longest ago go first (winners and trials alike). */
export function oldestOpeners(rows: OpenerRow[], size: number): OpenerRow[] {
  return rows
    .filter((r) => r.status === 'winner' || r.status === 'trial')
    .sort((a, b) => (a.lastCheckedAt ?? '').localeCompare(b.lastCheckedAt ?? ''))
    .slice(0, Math.max(0, size));
}

/** How many searches the credits allow, never more than a run may do. */
export function searchesAffordable(credits: number, perSearch = SEARCH_COST, max = MAX_SEARCHES_PER_RUN): number {
  if (!Number.isFinite(credits) || credits < perSearch) return 0;
  return Math.min(max, Math.floor(credits / perSearch));
}

// ---- Reading a result ----

/** Firecrawl sometimes returns google.com/goto?url=... links. The real address is inside. */
export function realUrl(url: string): string {
  try {
    const u = new URL(url);
    if (/(^|\.)google\.[a-z.]+$/i.test(u.hostname) && u.pathname === '/goto') {
      const t = u.searchParams.get('url');
      if (t && /^https?:\/\//i.test(t)) return t;
    }
  } catch {
    /* not a web address: returned as it is */
  }
  return url;
}

const HOSTS: [RegExp, string][] = [
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$/, 'facebook'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)(x|twitter)\.com$/, 'x'],
  [/(^|\.)threads\.(net|com)$/, 'threads'],
  [/(^|\.)linkedin\.com$/, 'linkedin'],
  [/(^|\.)reddit\.com$/, 'reddit'],
  [/(^|\.)nairaland\.com$/, 'nairaland'],
  [/(^|\.)quora\.com$/, 'quora'],
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'],
];

/** The platform a result came from, read from its real address. Unknown sites give their own host name. */
export function platformOf(url: string): string {
  let host = '';
  try {
    host = new URL(realUrl(url)).hostname.toLowerCase();
  } catch {
    return 'web';
  }
  for (const [re, name] of HOSTS) if (re.test(host)) return name;
  return host.replace(/^www\./, '') || 'web';
}

export type Bucket = 'ask' | 'noise';
export type Sorted = { bucket: Bucket; why: string; seller: boolean };

const TOPIC_PAGE = /tiktok\.com\/(discover|tag|search)\b|instagram\.com\/(explore|tags|popular)\b|\/hashtag\/|\/search\?/i;
// A Google redirect whose real address could not be read (realUrl keeps it as it is): the page behind it is hidden, so it cannot be checked.
const HIDDEN_REDIRECT = /^https?:\/\/([a-z0-9-]+\.)*google\.[a-z.]+\/goto\b/i;

/** Feature 085c. True when the ADDRESS alone shows this is not a person's post: a topic or hashtag page, or a hidden Google redirect. Never looks at the text. */
export function isJunkAddress(url: string): boolean {
  const u = realUrl(url);
  return TOPIC_PAGE.test(u) || HIDDEN_REDIRECT.test(u);
}
const ASK = /\b(i need|i['’]m looking for|i am looking for|looking for|who knows|who fit|who get|anyone (know|knows|who can|that can|with)|please recommend|recommend(ation|ations)?|where can i (get|find|buy)|in need of|need an?\b|wanted)\b/i;
const JOB_ADVERT = /\b(vacanc(y|ies)|we are hiring|now hiring|apply (now|here)|job seeker|seeking (a )?(job|employment|work)|looking for (a )?(job|employment|work)\b|open to work)\b/i;
const OTHER_NOISE = /\b(flights?|airfares?|conference|webinar|lyrics|obituary|breaking news|spell caster|love spell)\b/i;
const SELLER = /\b(dm|inbox|whatsapp)\s+(us|me|now|to order)\b|\b(call|text)\s+(us|now)\b|\bwe (offer|sell|deliver|provide|make|do)\b|\border now\b|\bfor sale\b|\bcontact us\b/i;

/** Sorts one result by its address and text. `seller` is true when an ask is mixed with seller wording; those never count as clear. */
export function sortHit(url: string, text: string): Sorted {
  if (isJunkAddress(url)) return { bucket: 'noise', why: 'topic page or hidden redirect, not a post', seller: false };
  if (JOB_ADVERT.test(text)) return { bucket: 'noise', why: 'job advert or job seeker', seller: false };
  const ask = ASK.test(text);
  if (!ask) return { bucket: 'noise', why: OTHER_NOISE.test(text) ? 'not a request (news, travel, events or similar)' : 'no request wording', seller: false };
  return { bucket: 'ask', why: 'has request wording', seller: SELLER.test(text) };
}

// ---- Reading the age of a result from its snippet ----

const DAY = 86_400_000;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const REL = /\b(\d{1,3})\s*(minutes?|mins?|hours?|hrs?|days?|weeks?|wks?|months?|mos?|years?|yrs?|[mhdwy])\s+ago\b/i;
const SHORT = /(?:^|[\s·•|.,-])(\d{1,2})\s?([hdwy])(?=$|[\s·•|.,)-])/i;
const ISO = /\b(20\d{2})-(\d{2})-(\d{2})\b/;
const MDY = new RegExp(`\\b${MONTH}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b`, 'i');
const DMY = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}\\.?(?:,?\\s+(20\\d{2}))?\\b`, 'i');
const UNIT_MS: Record<string, number> = { m: 60_000, h: 3_600_000, d: DAY, w: 7 * DAY, mo: 30 * DAY, y: 365 * DAY };

function unitKey(u: string): string {
  const x = u.toLowerCase();
  if (x.startsWith('mo')) return 'mo';
  if (x.startsWith('min') || x === 'm') return 'm';
  if (x.startsWith('h')) return 'h';
  if (x.startsWith('d')) return 'd';
  if (x.startsWith('w')) return 'w';
  if (x.startsWith('y')) return 'y';
  return 'd';
}

function fromParts(y: number | null, m: number, d: number, now: Date): number | null {
  if (m < 0 || d < 1 || d > 31) return null;
  let year = y ?? now.getUTCFullYear();
  let at = Date.UTC(year, m, d, 12);
  if (y === null && at > now.getTime() + DAY) { year -= 1; at = Date.UTC(year, m, d, 12); }
  return Number.isNaN(at) ? null : at;
}

/** The time a snippet says it was posted, or null when it says nothing usable. Reads "2y", "3 days ago", "2026-12-13", "Dec 13, 2026" and "Nov 3". */
export function ageHint(text: string, now: Date): { at: number; how: string } | null {
  const rel = text.match(REL);
  if (rel) return { at: now.getTime() - Number(rel[1]) * (UNIT_MS[unitKey(rel[2] ?? 'd')] ?? DAY), how: `"${rel[0]}"` };
  const short = text.slice(0, 160).match(SHORT);
  if (short) return { at: now.getTime() - Number(short[1]) * (UNIT_MS[unitKey(short[2] ?? 'd')] ?? DAY), how: `"${short[1]}${short[2]}"` };
  const iso = text.match(ISO);
  if (iso) {
    const at = fromParts(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), now);
    if (at !== null) return { at, how: iso[0] };
  }
  const mdy = text.match(MDY);
  if (mdy) {
    const at = fromParts(mdy[3] ? Number(mdy[3]) : null, MONTHS.indexOf((mdy[1] ?? '').slice(0, 3).toLowerCase()), Number(mdy[2]), now);
    if (at !== null) return { at, how: mdy[0] };
  }
  const dmy = text.match(DMY);
  if (dmy) {
    const at = fromParts(dmy[3] ? Number(dmy[3]) : null, MONTHS.indexOf((dmy[2] ?? '').slice(0, 3).toLowerCase()), Number(dmy[1]), now);
    if (at !== null) return { at, how: dmy[0] };
  }
  return null;
}

/** True when a known time is older than the window (with one day of grace, because snippet dates have no clock time). */
export function tooOld(at: number, now: Date, days = RECENT_DAYS): boolean {
  return now.getTime() - at > (days + 1) * DAY;
}

// ---- Counting a run ----

export type Tally = { searched: number; credits: number; results: number; fresh: number; match: number; unclear: number; noise: number; old: number; repeats: number };
export const emptyTally = (): Tally => ({ searched: 0, credits: 0, results: 0, fresh: 0, match: 0, unclear: 0, noise: 0, old: 0, repeats: 0 });

/** Real requests found per credit spent, for the engine comparison. Zero when nothing was spent. */
export function perCredit(real: number, credits: number): number {
  return credits > 0 ? Math.round((real / credits) * 1000) / 1000 : 0;
}
