import { ITEMS, type Kind } from './query-items';
import { PLACES, ACTIVE_PLACES, type Place } from './query-places';

// Feature 056: X query shapes chosen by a live test on 2026-12-12 (28 day window, Port Harcourt).
//  - SHORT ask phrase + quoted place, e.g. "please recommend" "Port Harcourt": 3 to 5 real requests per search.
//  - Three exact parts (ask phrase + item + place), the 053 shape: 0 posts in 24 of 24 live searches.
//  - Area names as the place: 0 posts. Generic phrases like "who can" bring politics, so they are not used.
// So: tier 1 = short ask phrase + city (and state, and the one-word spelling people use). Tier 2 = natural language "<ask> <item> in <city>"
// per niche (unquoted, so X does not need every word). Live check of tier 2: 0 real requests in 6 searches (results were sellers' adverts),
// so it is low value and runs after tier 1. Tier 3 = short ask phrase + each area. Tier 1 comes first and is searched every day.
export const X_CAP_PER_NICHE = 25_000;
export const GENERAL_NICHE = 'Ask phrases'; // sorts before every real niche, so tier 1 wins ties when queries are picked

/** Short phrases people really use when they ask. Only phrases that returned requests in the live test, or close variants. */
export const ASKS = [
  'anyone know', 'does anyone know', 'please does anyone know', 'please recommend', 'can anyone recommend', 'kindly recommend',
  'any recommendation', 'recommend a good', 'looking for', 'I am looking for', "I'm looking for", 'urgently looking for',
  'I need', 'urgently need', 'I am in need of', 'in need of', 'abeg who get', 'abeg where', 'who dey sell', 'who dey do',
  'help me find', 'please help me find', 'where can I buy', 'where can I get', 'where can I find', 'where can I rent',
  'who sells', 'who is selling', 'who can supply', 'who can help me', 'I want to buy', 'I want to rent', 'I want to hire',
  'who does', 'who has a', 'who knows', 'any good', 'any plug for', 'any vendor for', 'drop your contact', 'send me contacts of',
];

const COMMON = ['anyone know', 'does anyone know', 'please recommend', 'can anyone recommend', 'looking for', 'I am looking for',
  'I need', 'urgently need', 'abeg who get', 'help me find', 'any good', 'recommend a good'];
const BY_KIND: Record<Exclude<Kind, 'mixed'>, string[]> = {
  goods: ['where can I buy', 'where can I get', 'who sells', 'who is selling', 'who can supply', 'I want to buy'],
  service: ['who does', 'I want to hire', 'who is good at', 'who is available', 'I need a reliable'],
  property: ['I want to rent', 'I need to rent', 'where can I rent', 'who has', 'I want to buy'],
};

export function xIntents(kind: Kind): string[] {
  return kind === 'mixed' ? [...COMMON, ...BY_KIND.goods, ...BY_KIND.service] : [...COMMON, ...BY_KIND[kind]];
}

const quote = (s: string) => `"${s}"`;
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/** Every number from 0 to total-1 exactly once, in a spread-out fixed order, so early queries cover many items. */
function* spread(total: number, seed: number): Generator<number> {
  if (total <= 0) return;
  let step = Math.max(1, Math.floor(total * 0.6180339887));
  while (gcd(step, total) !== 1) step += 1;
  let pos = seed % total;
  for (let j = 0; j < total; j++) { yield pos; pos = (pos + step) % total; }
}

/** Tier 1: short ask phrase + the city, then + the state. These are the queries that work best, so they run first. */
export function generalXQueries(place: Place, seen: Set<string>): string[] {
  const out: string[] = [];
  const names = [place.city, `${place.state} State`, place.city.replace(/\s+/g, '').replace(/^(.)(.*)$/, (_m, a: string, b: string) => a.toUpperCase() + b.toLowerCase())]; // 'Portharcourt' is how many people type it
  for (const name of names) {
    for (const a of ASKS) {
      const q = `${quote(a)} ${quote(name)}`;
      const k = q.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(q); }
    }
  }
  return out;
}

/** Tier 2: natural language per niche, "<ask> <item> in <city>". Unquoted, so the search can match meaning, not every word. */
export function nicheXQueries(niche: string, place: Place, seen: Set<string>, cap = X_CAP_PER_NICHE): string[] {
  const def = ITEMS[niche];
  const its = xIntents(def.kind);
  const words = def.words;
  const out: string[] = [];
  const total = words.length * its.length;
  const seed = hash(`${niche}|x|${place.city}`);
  for (const n of spread(total, seed)) {
    if (out.length >= cap) break;
    const q = `${its[n % its.length]} ${words[Math.floor(n / its.length)]} in ${place.city}`;
    const k = q.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

/** Tier 3: short ask phrase + each area. Least productive in the live test, so last. */
export function areaXQueries(place: Place, seen: Set<string>): string[] {
  const out: string[] = [];
  for (const a of COMMON) for (const area of place.areas) {
    const q = `${quote(a)} ${quote(area)}`;
    const k = q.toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push(q); }
  }
  return out;
}

export interface XPlanned { niche: string; query: string }
const memo = new Map<string, XPlanned[]>();

/** Every X query for the active places: tier 1, then niches taking turns for tier 2, then tier 3. */
export function xPlan(placeNames: string[] = ACTIVE_PLACES): XPlanned[] {
  const key = placeNames.join(',');
  const hit = memo.get(key);
  if (hit) return hit;
  const all: XPlanned[] = [];
  const seen = new Set<string>();
  for (const name of placeNames) {
    const place = PLACES[name];
    for (const query of generalXQueries(place, seen)) all.push({ niche: GENERAL_NICHE, query });
    const lists = Object.keys(ITEMS).map((n) => ({ niche: n, qs: nicheXQueries(n, place, seen) }));
    const longest = Math.max(...lists.map((l) => l.qs.length));
    for (let i = 0; i < longest; i++) for (const l of lists) if (i < l.qs.length) all.push({ niche: l.niche, query: l.qs[i] });
    for (const query of areaXQueries(place, seen)) all.push({ niche: GENERAL_NICHE, query });
  }
  memo.set(key, all);
  return all;
}
