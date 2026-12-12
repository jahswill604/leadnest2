import { ITEMS, type Kind } from './query-items';
import { PLACES, ACTIVE_PLACES, type Place } from './query-places';

// Feature 053: X queries in the way people really ask, with quoted phrases. X needs every word to match, so the old loose
// keyword strings found nothing (240 of 277 searches came back empty). Shape: "<ask phrase>" <item> "<place>".
// Tier 1 is city wide and runs first. Tier 2 repeats every item and phrase for each area of the place.
export const X_CAP_PER_NICHE = 25_000; // owner asked for 10,000 to 50,000 per niche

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
const item = (w: string) => (/\s/.test(w) ? quote(w) : w);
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

/** Queries for one niche in priority order. `seen` is shared so no query repeats. */
export function nicheXQueries(niche: string, place: Place, seen: Set<string>, cap = X_CAP_PER_NICHE): string[] {
  const def = ITEMS[niche];
  const its = xIntents(def.kind);
  const words = def.words;
  const out: string[] = [];
  const push = (s: string) => {
    const k = s.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    out.push(s);
  };
  const seed = hash(`${niche}|x|${place.city}`);
  const t1 = words.length * its.length;
  for (const n of spread(t1, seed)) {
    if (out.length >= cap) break;
    push(`${quote(its[n % its.length])} ${item(words[Math.floor(n / its.length)])} ${quote(place.city)}`);
  }
  const A = place.areas;
  for (const n of spread(t1 * A.length, seed + 1)) {
    if (out.length >= cap) break;
    const m = Math.floor(n / A.length);
    push(`${quote(its[m % its.length])} ${item(words[Math.floor(m / its.length)])} ${quote(A[n % A.length])}`);
  }
  return out;
}

export interface XPlanned { niche: string; query: string }
const memo = new Map<string, XPlanned[]>();

/** Every X query for the active places, niches taking turns so all niches move forward together. */
export function xPlan(placeNames: string[] = ACTIVE_PLACES): XPlanned[] {
  const key = placeNames.join(',');
  const hit = memo.get(key);
  if (hit) return hit;
  const all: XPlanned[] = [];
  const seen = new Set<string>();
  for (const name of placeNames) {
    const lists = Object.keys(ITEMS).map((n) => ({ niche: n, qs: nicheXQueries(n, PLACES[name], seen) }));
    const longest = Math.max(...lists.map((l) => l.qs.length));
    for (let i = 0; i < longest; i++) for (const l of lists) if (i < l.qs.length) all.push({ niche: l.niche, query: l.qs[i] });
  }
  memo.set(key, all);
  return all;
}
