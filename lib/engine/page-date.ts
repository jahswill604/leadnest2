// Feature 081e. Finds when a web page or post was made, from its details or its first lines of text.
// Pure code, no network. Used by the test page "Search everywhere".

const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5,
  jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
};
const MONTH_WORDS = 'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec';
const UNIT_MS: Record<string, number> = { second: 1000, sec: 1000, minute: 60_000, min: 60_000, hour: 3_600_000, hr: 3_600_000, day: 86_400_000, week: 7 * 86_400_000, wk: 7 * 86_400_000, month: 30 * 86_400_000, year: 365 * 86_400_000 };

export const META_DATE_KEYS = [
  'publishedTime', 'article:published_time', 'og:published_time', 'datePublished', 'dc.date', 'dcterms.created',
  'dcterms.date', 'date', 'pubdate', 'publish-date', 'article:published', 'og:article:published_time', 'created', 'uploadDate',
];

// A date is believable if it is not in the future and not older than 2015.
function sane(t: number, now: number): boolean {
  return Number.isFinite(t) && t <= now + 86_400_000 && t >= Date.UTC(2015, 0, 1);
}

export function dateFromMeta(meta: Record<string, unknown>, now: number): number | null {
  const lower: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) lower[k.toLowerCase()] = v;
  for (const k of META_DATE_KEYS) {
    const raw = lower[k.toLowerCase()];
    const v = Array.isArray(raw) ? raw[0] : raw;
    const t = Date.parse(String(v ?? ''));
    if (sane(t, now)) return t;
  }
  return null;
}

// Looks only at the top of the page text, where the post date usually sits.
export function dateFromText(text: string, now: number): number | null {
  const top = text.slice(0, 2500);
  const rel = top.match(/\b(\d{1,3})\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|wks?|months?|years?)\s+ago\b/i);
  if (rel) {
    const unit = rel[2].toLowerCase().replace(/s$/, '');
    const ms = UNIT_MS[unit];
    if (ms) return now - Number(rel[1]) * ms;
  }
  if (/\bjust now\b/i.test(top)) return now;
  if (/\byesterday\b/i.test(top)) return now - 86_400_000;
  const iso = top.match(/\b(20\d{2})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (iso) {
    const t = Date.UTC(+iso[1], +iso[2] - 1, +iso[3], +(iso[4] ?? 12), +(iso[5] ?? 0));
    if (sane(t, now)) return t;
  }
  const mdy = top.match(new RegExp(`\\b(${MONTH_WORDS})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d{2})\\b`, 'i'));
  if (mdy) {
    const t = Date.UTC(+mdy[3], MONTHS[mdy[1].toLowerCase()], +mdy[2], 12);
    if (sane(t, now)) return t;
  }
  const dmy = top.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_WORDS})\\.?,?\\s+(20\\d{2})\\b`, 'i'));
  if (dmy) {
    const t = Date.UTC(+dmy[3], MONTHS[dmy[2].toLowerCase()], +dmy[1], 12);
    if (sane(t, now)) return t;
  }
  return null;
}

export type PageDate = { at: number; how: 'details' | 'text' } | null;

export function pageDate(meta: Record<string, unknown>, markdown: string, now: number): PageDate {
  const m = dateFromMeta(meta, now);
  if (m !== null) return { at: m, how: 'details' };
  const t = dateFromText(markdown, now);
  return t !== null ? { at: t, how: 'text' } : null;
}
