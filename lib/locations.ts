// Feature 111 (Handoff 118): states and open places. Pure functions, no database, so they can be tested.
// The list of open places lives in the database (table open_locations). The screen and the server action both run checkLocation,
// and the database has its own trigger (profiles_check_location), so the screen is never the only lock.

export const NIGERIA_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi",
  "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers",
  "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;

export type OpenLocation = { state: string; cities: string[] };

// Used only when the table can not be read. It is the one place LeadNest works in today.
export const DEFAULT_OPEN: OpenLocation[] = [{ state: "Rivers", cities: ["Port Harcourt"] }];

const clean = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

// Turns the table rows into one entry per state.
export function groupOpen(rows: ReadonlyArray<{ state?: unknown; city?: unknown }> | null | undefined): OpenLocation[] {
  const map = new Map<string, string[]>();
  for (const r of rows ?? []) {
    const state = clean(r?.state);
    const city = clean(r?.city);
    if (!state || !city) continue;
    const list = map.get(state) ?? [];
    if (!list.includes(city)) list.push(city);
    map.set(state, list);
  }
  return Array.from(map, ([state, cities]) => ({ state, cities: cities.sort() }));
}

export function openCities(open: OpenLocation[], state: string): string[] {
  return open.find((o) => o.state === state)?.cities ?? [];
}

export function isStateOpen(open: OpenLocation[], state: string): boolean {
  return openCities(open, state).length > 0;
}

// "For now LeadNest works in Port Harcourt only." Built from the open places, so it stays true when more are opened.
export function comingSoonNote(open: OpenLocation[]): string {
  const places = open.flatMap((o) => o.cities).sort();
  if (places.length === 0) return "LeadNest is not open in any city yet.";
  const list = places.length === 1 ? places[0] : `${places.slice(0, -1).join(", ")} and ${places[places.length - 1]}`;
  return `For now LeadNest works in ${list} only.`;
}

export type LocationResult =
  | { ok: true; state: string; city: string }
  | { ok: false; field: "state" | "city"; error: string };

// Checks the state and city a person picked.
//  * The state must be one of the real states.
//  * A normal user must pick an OPEN state and one of its open cities.
//  * The owner may pick any state. For a state with no open city the owner types the city (2 to 120 letters).
export function checkLocation(stateIn: unknown, cityIn: unknown, open: OpenLocation[], owner = false): LocationResult {
  const wanted = clean(stateIn).toLowerCase();
  const state = NIGERIA_STATES.find((s) => s.toLowerCase() === wanted);
  if (!state) return { ok: false, field: "state", error: "Pick your state from the list." };

  const cities = openCities(open, state);
  if (!owner && cities.length === 0) {
    return { ok: false, field: "state", error: `${state} is coming soon. ${comingSoonNote(open)}` };
  }

  const cityText = clean(cityIn);
  const match = cities.find((c) => c.toLowerCase() === cityText.toLowerCase());
  if (match) return { ok: true, state, city: match };

  if (owner && cities.length === 0 && cityText.length >= 2 && cityText.length <= 120) {
    return { ok: true, state, city: cityText };
  }
  return { ok: false, field: "city", error: owner && cities.length === 0 ? "Enter the city, at least 2 letters." : "Pick your city from the list." };
}
