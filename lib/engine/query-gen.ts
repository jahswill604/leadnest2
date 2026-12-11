import { ITEMS, INTENTS, TAILS, type Kind } from './query-items';
import { PLACES, ACTIVE_PLACES, type Place } from './query-places';

export type SearchKind = 'social' | 'web';
export interface Planned { niche: string; query: string }

export const PER_NICHE_CAP = 12_000; // per niche, per search kind, per place
const MIN_WORDS = 3; // short queries only (note 030: 3 to 8 words)
const MAX_WORDS = 8;

const words = (s: string) => s.trim().split(/\s+/).length;
const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Every combination of the given list sizes exactly once, in a spread-out fixed order (no big arrays). */
function* sample(sizes: number[], seed: number): Generator<number[]> {
  const total = sizes.reduce((a, b) => a * b, 1);
  if (total === 0) return;
  let step = Math.max(1, Math.floor(total * 0.6180339887));
  while (gcd(step, total) !== 1) step += 1;
  let pos = seed % total;
  for (let j = 0; j < total; j++) {
    let n = pos;
    const idx: number[] = [];
    for (let d = sizes.length - 1; d >= 0; d--) { idx[d] = n % sizes[d]; n = Math.floor(n / sizes[d]); }
    yield idx;
    pos = (pos + step) % total;
  }
}

function intentsFor(sk: SearchKind, kind: Kind): string[] {
  if (sk === 'web') return INTENTS.web;
  const extra = kind === 'mixed' ? [...INTENTS.goods, ...INTENTS.service] : INTENTS[kind];
  return [...INTENTS.all, ...extra];
}

interface Tier { sizes: number[]; make: (i: number[]) => string }

/** Head tiers are city wide and run first. Area tiers are mixed together after them. */
function tiersFor(sk: SearchKind, w: string[], it: string[], tl: string[], p: Place) {
  const [W, I, T, A] = [w.length, it.length, tl.length, p.areas.length];
  const c = p.city;
  const head: Tier[] = sk === 'social'
    ? [{ sizes: [W, I], make: ([a, b]) => `${c} ${it[b]} ${w[a]}` }, { sizes: [W, T], make: ([a, b]) => `${w[a]} ${c} ${tl[b]}` }]
    : [{ sizes: [W, I], make: ([a, b]) => `${it[b]} ${w[a]} ${c}` }, { sizes: [W, T], make: ([a, b]) => `${w[a]} ${c} ${tl[b]}` }];
  const area: Tier[] = sk === 'social'
    ? [
        { sizes: [W, I, A], make: ([a, b, d]) => `${it[b]} ${w[a]} in ${p.areas[d]}` },
        { sizes: [W, I, A], make: ([a, b, d]) => `${p.areas[d]} ${it[b]} ${w[a]}` },
        { sizes: [W, T, A], make: ([a, b, d]) => `${w[a]} ${p.areas[d]} ${tl[b]}` },
      ]
    : [
        { sizes: [W, I, A], make: ([a, b, d]) => `${it[b]} ${w[a]} in ${p.areas[d]}` },
        { sizes: [W, T, A], make: ([a, b, d]) => `${w[a]} ${p.areas[d]} ${tl[b]}` },
        { sizes: [W, I, A], make: ([a, b, d]) => `${it[b]} ${w[a]} ${p.areas[d]}` },
      ];
  return { head, area };
}

/** Queries for one niche in priority order. `seen` is shared so no query repeats across niches. */
export function nicheQueries(niche: string, sk: SearchKind, place: Place, seen: Set<string>, cap = PER_NICHE_CAP): string[] {
  const def = ITEMS[niche];
  const out: string[] = [];
  const push = (q: string) => {
    const k = q.toLowerCase();
    const n = words(q);
    if (seen.has(k) || n < MIN_WORDS || n > MAX_WORDS) return;
    seen.add(k);
    out.push(q);
  };
  const { head, area } = tiersFor(sk, def.words, intentsFor(sk, def.kind), TAILS[sk], place);
  const seed = hash(`${niche}|${sk}|${place.city}`);
  for (const t of head) for (const i of sample(t.sizes, seed)) push(t.make(i));
  const its = area.map((t, n) => sample(t.sizes, seed + n));
  const done = its.map(() => false);
  while (out.length < cap && done.includes(false)) {
    for (let n = 0; n < its.length && out.length < cap; n++) {
      if (done[n]) continue;
      const r = its[n].next();
      if (r.done) done[n] = true; else push(area[n].make(r.value));
    }
  }
  return out.slice(0, cap);
}

const memo = new Map<string, Planned[]>();

/** Every query for the active places, niches taking turns so all niches move forward together. */
export function plan(sk: SearchKind, placeNames: string[] = ACTIVE_PLACES): Planned[] {
  const key = `${sk}|${placeNames.join(',')}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const all: Planned[] = [];
  const seen = new Set<string>();
  for (const name of placeNames) {
    const lists = Object.keys(ITEMS).map((n) => ({ niche: n, qs: nicheQueries(n, sk, PLACES[name], seen) }));
    const longest = Math.max(...lists.map((l) => l.qs.length));
    for (let i = 0; i < longest; i++) for (const l of lists) if (i < l.qs.length) all.push({ niche: l.niche, query: l.qs[i] });
  }
  memo.set(key, all);
  return all;
}
