// Short queries (3 to 8 words, no operators) work best on X search (note 030). Niche names match lib/engine/niche.ts.
// The big list comes from query-gen.ts (10,000+ per niche). The first 102 below stay first so rows already in `sources` keep their order.
import { plan } from './query-gen';

const LEGACY: Record<string, string[]> = {
  'Real estate': ['apartment', 'flat', 'house', 'land', 'self contain'],
  Cars: ['car', 'mechanic', 'driver'],
  'Phones and electronics': ['phone', 'laptop', 'generator', 'inverter'],
  Fashion: ['tailor', 'wig', 'shoes', 'hair stylist'],
  'Home services': ['plumber', 'electrician', 'cleaner', 'painter', 'AC technician'],
  Events: ['photographer', 'event hall', 'decorator', 'MC'],
  'Food and catering': ['caterer', 'cake', 'chops', 'baker'],
  'Business services': ['logistics', 'dispatch rider', 'website designer', 'printing', 'graphic designer'],
};
const LEGACY_INTENTS = ['please I need', 'looking for', 'who can recommend'];

export interface XQuery { niche: string; query: string }

let cached: XQuery[] | null = null;

/** Every query the X batch can run. Order is stable; `seed.ts` adds them to `sources` in this order and the sources table decides which run next. */
export function xQueries(): XQuery[] {
  if (cached) return cached;
  const out: XQuery[] = [];
  const seen = new Set<string>();
  const add = (niche: string, query: string) => {
    const k = query.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ niche, query });
  };
  for (const [niche, words] of Object.entries(LEGACY))
    for (const w of words) for (const i of LEGACY_INTENTS) add(niche, `Port Harcourt ${i} ${w}`);
  for (const q of plan('social')) add(q.niche, q.query);
  cached = out;
  return out;
}
