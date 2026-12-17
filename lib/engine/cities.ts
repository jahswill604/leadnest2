// Feature 078 (owner, 2026-12-13): posts about other states are kept in the database, hidden from users, so adding a state later needs no new research.
// Feature 079a: the same list now also finds which cities a post names (namedCities), and holds the Port Harcourt words that used to live in social.ts.
// Plain code, no AI, no database. The city names match the ones Market Square uses.
// Only clear city names (and a few well known areas) are listed. Words that also mean something else (Jos, Aba, Benin) are left out on purpose.

export const PORT_HARCOURT = 'Port Harcourt';
// Feature 133: the city of a post that names no city at all. It is NOT Port Harcourt. The Unclear page already shows a missing city as "Unknown".
export const UNKNOWN_CITY = 'Unknown';

// Feature 053: more Port Harcourt areas, so a post that names only the area (for example Borokiri) is not thrown out.
export const PH = /port\s*-?\s*harcourt|\bPH\b|\bphc\b|rumuokoro|rumuola|rumuomoi|trans[\s-]?amadi|eliozu|\bwoji\b|diobu|peter odili|odili road|ada george|rukpokwu|choba|elelenwo|d[\s-]?line|old\s*gra|rumuigbo|rumuibekwe|rumueme|rumuodara|rumuogba|borokiri|abuloma|ozuoba|\beleme\b|oyigbo|igwuruta|alakahia|elekahia|amadi\s*ama|obio[\s-]?akpor|ogbogoro|rumuepirikom|mgbuoba|\bokuru\b|iriebe/i;
// Feature 069: "PH" also means the Philippines; its sell and buy shorthand and peso prices mark those posts.
export const PHILIPPINES = /₱|\bwt[sb]\b|\blf[bs]\b|carousell|shopee|lazada/i;

const CITIES: [string, RegExp][] = [
  ['Lagos', /\b(lagos|ikeja|lekki|yaba|surulere|ajah|ikorodu|ikoyi|festac|oshodi|mushin|victoria island)\b/i],
  ['Abuja', /\b(abuja|gwarinpa|wuse|garki|maitama|kubwa|lugbe|jabi|asokoro|nyanya|lokogoma|utako)\b/i],
  ['Ibadan', /\b(ibadan|bodija|iwo road|challenge ibadan)\b/i],
  ['Kano', /\bkano\b/i],
  ['Kaduna', /\bkaduna\b/i],
  ['Enugu', /\benugu\b/i],
  ['Benin City', /\bbenin city\b/i],
  ['Owerri', /\bowerri\b/i],
  ['Uyo', /\buyo\b/i],
  ['Warri', /\bwarri\b/i],
  ['Calabar', /\bcalabar\b/i],
  ['Abeokuta', /\babeokuta\b/i],
  ['Ilorin', /\bilorin\b/i],
  ['Asaba', /\basaba\b/i],
  ['Akure', /\bakure\b/i],
  ['Onitsha', /\bonitsha\b/i],
  ['Awka', /\bawka\b/i],
  ['Osogbo', /\bosogbo\b/i],
  ['Abakaliki', /\babakaliki\b/i],
  ['Umuahia', /\bumuahia\b/i],
  ['Lokoja', /\blokoja\b/i],
  ['Minna', /\bminna\b/i],
  ['Makurdi', /\bmakurdi\b/i],
  ['Maiduguri', /\bmaiduguri\b/i],
  ['Zaria', /\bzaria\b/i],
];

/** The one other city a post is about, or null when it names none, or names two different cities (then it is not clear which one it means). */
export function detectCity(text: string): string | null {
  const hits = CITIES.filter(([, re]) => re.test(text)).map(([name]) => name);
  return hits.length === 1 ? hits[0] : null;
}

/** Every city a post names, Port Harcourt first (when it is named and the post is not about the Philippines), then the others in list order. */
export function namedCities(text: string): string[] {
  const out: string[] = [];
  if (PH.test(text) && !PHILIPPINES.test(text)) out.push(PORT_HARCOURT);
  for (const [name, re] of CITIES) if (re.test(text)) out.push(name);
  return out;
}
