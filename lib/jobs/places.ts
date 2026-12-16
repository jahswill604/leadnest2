// Feature 116b2. The country, state and city choices for the job search form. No database, no network.
import { NIGERIA_STATES } from '@/lib/locations';

export const COUNTRIES = ['Nigeria'] as const;
export const STATES: readonly string[] = NIGERIA_STATES;

// Main job cities per state. A state not listed here has no city choice: the search then covers the whole state.
const CITIES: Record<string, string[]> = {
  'Rivers': ['Port Harcourt', 'Obio-Akpor', 'Eleme', 'Oyigbo'],
  'Lagos': ['Ikeja', 'Lekki', 'Victoria Island', 'Yaba', 'Surulere', 'Ikorodu', 'Apapa'],
  'FCT': ['Abuja', 'Garki', 'Wuse', 'Maitama', 'Gwarinpa'],
  'Oyo': ['Ibadan'],
  'Kano': ['Kano'],
  'Kaduna': ['Kaduna'],
  'Edo': ['Benin City'],
  'Enugu': ['Enugu'],
  'Anambra': ['Awka', 'Onitsha', 'Nnewi'],
  'Delta': ['Warri', 'Asaba'],
  'Akwa Ibom': ['Uyo'],
  'Ogun': ['Abeokuta'],
  'Cross River': ['Calabar'],
  'Kwara': ['Ilorin'],
  'Plateau': ['Jos'],
  'Imo': ['Owerri'],
  'Abia': ['Aba', 'Umuahia'],
};

export const citiesFor = (state: string): string[] => CITIES[state] ?? [];
export const CITY_STATES = Object.keys(CITIES);
