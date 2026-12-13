// Feature 073a: filters, groups and ranking for the owner's Unclear list. Pure code, no database, no AI.
// The groups and the ranking are read from what is already stored (source, reason, city, niche, contact, posted_at).

export type UnclearRow = {
  id: string;
  source: string;
  source_url: string;
  post_text: string;
  city: string | null;
  niche: string | null;
  intent_reason: string | null;
  posted_at: string;
  contact: string | null;
};

export const WHY_LIST = ['Job post', 'No clear request', 'AI unsure', 'No buy sign', 'No contact', 'Too old or weak', 'Other'] as const;
export type Why = (typeof WHY_LIST)[number];
export const SOURCES = ['X', 'Market Square', 'Instagram', 'TikTok', 'Other'] as const;
export type SourceGroup = (typeof SOURCES)[number];
export const AGES = ['1', '7', '28'] as const;
export const AGE_LABEL: Record<string, string> = { '1': 'Last 24 hours', '7': 'Last 7 days', '28': 'Last 28 days' };
export const PAGE_SIZE = 50;
const DAY = 86_400_000;

/** Every group a post belongs to. A post can hold several reasons, so it can sit in more than one group. */
export function whysOf(reason: string | null): Why[] {
  const r = reason ?? '';
  const out: Why[] = [];
  if (/job post|job seeker|work seeker|job request/i.test(r)) out.push('Job post');
  if (/no clear (first-person )?request|points at a picture|joined excerpts|general comment|not a (product|request)|info request|seeking (purchase info|recommendation)/i.test(r)) out.push('No clear request');
  if (/^AI:|AI could not/i.test(r)) out.push('AI unsure');
  if (/no clear sign|no purchase intent|not a purchase/i.test(r)) out.push('No buy sign');
  if (/no contact/i.test(r)) out.push('No contact');
  if (/older than|too old|too weak/i.test(r)) out.push('Too old or weak');
  return out.length ? out : ['Other'];
}

export function sourceOf(source: string): SourceGroup {
  if (/^(x\.com|x \()/i.test(source)) return 'X';
  if (/^marketsquare/i.test(source)) return 'Market Square';
  if (/^instagram/i.test(source)) return 'Instagram';
  if (/^tiktok/i.test(source)) return 'TikTok';
  return 'Other';
}

/** A way to reach the poster: an X profile, a phone, or any contact that is not just the Market Square page itself. */
export const hasContact = (r: Pick<UnclearRow, 'contact'>) => !!r.contact && !/marketsquare\.africa\/requests\//i.test(r.contact);

export function ageDays(postedAt: string, now: Date): number {
  return Math.max(0, (now.getTime() - new Date(postedAt).getTime()) / DAY);
}

/** Higher = look at it first: Port Harcourt, a way to reach the poster, fresh, and not a job ad. */
export function rank(r: UnclearRow, now: Date): number {
  const age = ageDays(r.posted_at, now);
  const whys = whysOf(r.intent_reason);
  return (
    (r.city === 'Port Harcourt' ? 40 : 0) +
    (hasContact(r) ? 20 : 0) +
    (age <= 1 ? 20 : age <= 7 ? 10 : 0) +
    (whys.includes('Job post') ? -15 : 10) +
    (whys.includes('AI unsure') || whys.includes('No buy sign') ? -5 : 0)
  );
}

export type Filters = { source?: string; why?: string; city?: string; cat?: string; age?: string; contact?: string; q?: string; sort?: string };

export function matches(r: UnclearRow, f: Filters, now: Date): boolean {
  if (f.source && sourceOf(r.source) !== f.source) return false;
  if (f.why && !whysOf(r.intent_reason).includes(f.why as Why)) return false;
  if (f.city && (r.city ?? 'Unknown') !== f.city) return false;
  if (f.cat && (r.niche ?? 'No category') !== f.cat) return false;
  if (f.age && ageDays(r.posted_at, now) > Number(f.age)) return false;
  if (f.contact === '1' && !hasContact(r)) return false;
  if (f.q && !r.post_text.toLowerCase().includes(f.q.toLowerCase())) return false;
  return true;
}

/** The filtered rows, best first (default) or newest first. */
export function arrange(rows: UnclearRow[], f: Filters, now: Date): UnclearRow[] {
  const kept = rows.filter((r) => matches(r, f, now));
  const t = (r: UnclearRow) => new Date(r.posted_at).getTime();
  return f.sort === 'new' ? kept.sort((a, b) => t(b) - t(a)) : kept.sort((a, b) => rank(b, now) - rank(a, now) || t(b) - t(a));
}

export type Counts = Record<string, number>;
const bump = (c: Counts, k: string) => { c[k] = (c[k] ?? 0) + 1; };

/** How many posts sit in each filter option (over all waiting posts), for the numbers shown in the filter menus. */
export function facets(rows: UnclearRow[], now: Date) {
  const source: Counts = {}, why: Counts = {}, city: Counts = {}, cat: Counts = {}, age: Counts = {};
  let contact = 0;
  for (const r of rows) {
    bump(source, sourceOf(r.source));
    for (const w of whysOf(r.intent_reason)) bump(why, w);
    bump(city, r.city ?? 'Unknown');
    bump(cat, r.niche ?? 'No category');
    const a = ageDays(r.posted_at, now);
    for (const d of AGES) if (a <= Number(d)) bump(age, d);
    if (hasContact(r)) contact += 1;
  }
  return { source, why, city, cat, age, contact };
}

/** Option names sorted by count, with the pinned one first when it exists. Capped so a menu stays short on a phone. */
export function topKeys(c: Counts, pin?: string, max = 15): string[] {
  const keys = Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b)).slice(0, max);
  if (pin && c[pin] && !keys.includes(pin)) keys.unshift(pin);
  return pin && keys.includes(pin) ? [pin, ...keys.filter((k) => k !== pin)] : keys;
}

/** Menu counts that narrow as the owner filters: each menu counts the posts that pass every OTHER filter, so its numbers say what picking that option would give. */
export function narrowFacets(rows: UnclearRow[], f: Filters, now: Date) {
  const part = (k: keyof Filters) => facets(rows.filter((r) => matches(r, { ...f, [k]: undefined }, now)), now);
  return { source: part('source').source, why: part('why').why, city: part('city').city, cat: part('cat').cat, age: part('age').age, contact: part('contact').contact };
}
