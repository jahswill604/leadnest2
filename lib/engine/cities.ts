// Feature 078 (owner, 2026-12-13): posts about other states are kept in the database, hidden from users, so adding a state later needs no new research.
// Plain code, no AI, no database. Used only for X posts that do not mention Port Harcourt. The city names match the ones Market Square uses.
// Only clear city names (and a few well known areas) are listed. Words that also mean something else (Jos, Aba, Benin) are left out on purpose.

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
