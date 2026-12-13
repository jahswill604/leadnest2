// Feature 076 part 2: the plain rules of the daily "add 5 new searches". No database, no network, so every rule is tested.
// A search is one short ask phrase plus one place, both in quotes, like the winners: "I need" "Port Harcourt".
import { isShortAsk } from './x-cycle-calc';

export const DAILY_COUNT = 5;
export const MIN_HOURS_BETWEEN = 20; // the heartbeat calls every 30 minutes; one batch per day is enough

/** Ask phrases that are known to work (the winning phrases) plus close variations. The AI adds more on top. */
export const BASE_PHRASES = [
  'I need',
  "I'm looking for",
  'looking for',
  'please recommend',
  'can anyone recommend',
  'where can I get',
  'where can I find',
  'where can I buy',
  'please does anyone know',
  'anyone know',
  'who knows',
  'in need of',
  'need help',
  'recommend',
  'abeg who get',
];

export type Place = { state: string; names: string[] };

// The 36 states and the FCT with the ways people write them. From knowledge, not checked live: the owner should check the list.
// The first name is the capital or main city (the spelling used first); then the state name.
export const PLACES: Place[] = [
  { state: 'Abia', names: ['Umuahia', 'Aba', 'Abia State'] },
  { state: 'Adamawa', names: ['Yola', 'Adamawa State'] },
  { state: 'Akwa Ibom', names: ['Uyo', 'Akwa Ibom State'] },
  { state: 'Anambra', names: ['Awka', 'Onitsha', 'Anambra State'] },
  { state: 'Bauchi', names: ['Bauchi', 'Bauchi State'] },
  { state: 'Bayelsa', names: ['Yenagoa', 'Bayelsa State'] },
  { state: 'Benue', names: ['Makurdi', 'Benue State'] },
  { state: 'Borno', names: ['Maiduguri', 'Borno State'] },
  { state: 'Cross River', names: ['Calabar', 'Cross River State'] },
  { state: 'Delta', names: ['Asaba', 'Warri', 'Delta State'] },
  { state: 'Ebonyi', names: ['Abakaliki', 'Ebonyi State'] },
  { state: 'Edo', names: ['Benin City', 'Edo State'] },
  { state: 'Ekiti', names: ['Ado Ekiti', 'Ekiti State'] },
  { state: 'Enugu', names: ['Enugu', 'Enugu State'] },
  { state: 'FCT', names: ['Abuja', 'Garki', 'Wuse'] },
  { state: 'Gombe', names: ['Gombe', 'Gombe State'] },
  { state: 'Imo', names: ['Owerri', 'Imo State'] },
  { state: 'Jigawa', names: ['Dutse', 'Jigawa State'] },
  { state: 'Kaduna', names: ['Kaduna', 'Zaria', 'Kaduna State'] },
  { state: 'Kano', names: ['Kano', 'Kano State'] },
  { state: 'Katsina', names: ['Katsina', 'Katsina State'] },
  { state: 'Kebbi', names: ['Birnin Kebbi', 'Kebbi State'] },
  { state: 'Kogi', names: ['Lokoja', 'Kogi State'] },
  { state: 'Kwara', names: ['Ilorin', 'Kwara State'] },
  { state: 'Lagos', names: ['Lagos', 'Ikeja', 'Lekki', 'Lagos State'] },
  { state: 'Nasarawa', names: ['Lafia', 'Nasarawa State'] },
  { state: 'Niger', names: ['Minna', 'Niger State'] },
  { state: 'Ogun', names: ['Abeokuta', 'Ogun State'] },
  { state: 'Ondo', names: ['Akure', 'Ondo State'] },
  { state: 'Osun', names: ['Osogbo', 'Osun State'] },
  { state: 'Oyo', names: ['Ibadan', 'Oyo State'] },
  { state: 'Plateau', names: ['Jos', 'Plateau State'] },
  { state: 'Rivers', names: ['Port Harcourt', 'Portharcourt', 'Rivers State'] },
  { state: 'Sokoto', names: ['Sokoto', 'Sokoto State'] },
  { state: 'Taraba', names: ['Jalingo', 'Taraba State'] },
  { state: 'Yobe', names: ['Damaturu', 'Yobe State'] },
  { state: 'Zamfara', names: ['Gusau', 'Zamfara State'] },
];

const norm = (q: string) => q.toLowerCase().replace(/\s+/g, ' ').trim();
export const keyOf = (phrase: string, place: string) => norm(`"${phrase}" "${place}"`);

/** The same rule as phraseToQueries (074): 1 to 4 plain words, finished, no place inside. */
export function cleanPhrase(raw: string): string | null {
  const p = String(raw).replace(/["\u201c\u201d]/g, '').replace(/\s+/g, ' ').trim();
  if (p.length < 3 || p.length > 40 || !isShortAsk(p) || !/^[A-Za-z' ,?-]+$/.test(p)) return null;
  const lower = norm(p);
  for (const pl of PLACES) for (const n of pl.names) if (lower.includes(norm(n))) return null;
  if (/port\s?harcourt/i.test(p)) return null;
  return p;
}

/** The phrase out of a stored url such as x:query:"I need" "Port Harcourt". Null when it does not have the two quoted parts. */
export function phraseFromUrl(url: string): string | null {
  const m = url.match(/:query:"([^"]+)"\s+"([^"]+)"/);
  return m ? m[1] : null;
}

/** The stored key of any search url, whatever the platform, so a search stored for one platform is not added again. */
export function keyFromUrl(url: string): string {
  const m = url.match(/:query:(.*)$/);
  return norm(m ? m[1] : url);
}

export const buildUrl = (phrase: string, place: string, platform = 'x') => `${platform}:query:"${phrase}" "${place}"`;

/**
 * Picks up to `count` new pairs. One state per pair, so a day's batch is spread over different states. The states
 * rotate with the day number, so every state comes round. Inside a state the place spellings and the phrases are tried
 * in turn, and a pair that is stored already (winner, trial, blacklisted, anything) is skipped.
 */
export function pickNew(phrases: string[], stored: Set<string>, dayNumber: number, count = DAILY_COUNT): { phrase: string; place: string; state: string }[] {
  const clean = [...new Set(phrases.map(cleanPhrase).filter((p): p is string => !!p))];
  const out: { phrase: string; place: string; state: string }[] = [];
  if (!clean.length) return out;
  const taken = new Set(stored);
  const n = PLACES.length;
  const start = ((dayNumber * count) % n + n) % n;
  for (let i = 0; i < n && out.length < count; i++) {
    const st = PLACES[(start + i) % n];
    let done = false;
    for (let off = 0; off < clean.length && !done; off++) {
      // phrases rotate with the day so the same phrase does not always go first
      const phrase = clean[(dayNumber + i + off) % clean.length];
      for (const place of st.names) {
        const k = keyOf(phrase, place);
        if (taken.has(k)) continue;
        taken.add(k);
        out.push({ phrase, place, state: st.state });
        done = true;
        break;
      }
    }
  }
  return out;
}

export const dayNumber = (now = new Date()) => Math.floor(now.getTime() / 86_400_000);

/** True when the last daily batch is old enough for a new one. */
export const batchDue = (lastAt: string | null, now = new Date()): boolean =>
  !lastAt || now.getTime() - new Date(lastAt).getTime() >= MIN_HOURS_BETWEEN * 3_600_000;
