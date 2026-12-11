// Short queries (3 to 8 words, no operators) work best on X search (note 030). Niche names match lib/engine/niche.ts.
const WORDS: Record<string, string[]> = {
  'Real estate': ['apartment', 'flat', 'house', 'land', 'self contain'],
  Cars: ['car', 'mechanic', 'driver'],
  'Phones and electronics': ['phone', 'laptop', 'generator', 'inverter'],
  Fashion: ['tailor', 'wig', 'shoes', 'hair stylist'],
  'Home services': ['plumber', 'electrician', 'cleaner', 'painter', 'AC technician'],
  Events: ['photographer', 'event hall', 'decorator', 'MC'],
  'Food and catering': ['caterer', 'cake', 'chops', 'baker'],
  'Business services': ['logistics', 'dispatch rider', 'website designer', 'printing', 'graphic designer'],
};
const INTENTS = ['please I need', 'looking for', 'who can recommend'];

export interface XQuery { niche: string; query: string }

/** Every query the X batch can run. Order is stable; the sources table decides which run next. */
export function xQueries(): XQuery[] {
  const out: XQuery[] = [];
  for (const [niche, words] of Object.entries(WORDS))
    for (const w of words) for (const i of INTENTS) out.push({ niche, query: `Port Harcourt ${i} ${w}` });
  return out;
}
