// ASSUMPTION: request pages have "request" in the path. Check against the
// real sitemap in chunk 26 and change REQUEST_PATH if needed.
export const REQUEST_PATH = /\/requests?\//i;
export const MAX_PAGES_PER_RUN = 60;

// Slugs end like "needs-a-carpenter-in-abuja". A slug that names another city is skipped
// before any credit is spent. Port Harcourt and unknown places still go through.
const OTHER_CITIES = [
  'abuja', 'lagos', 'ibadan', 'kano', 'kaduna', 'enugu', 'benin', 'benin-city', 'warri', 'asaba',
  'onitsha', 'aba', 'owerri', 'uyo', 'calabar', 'jos', 'abeokuta', 'akure', 'ilorin', 'lokoja',
  'makurdi', 'maiduguri', 'sokoto', 'yola', 'awka', 'umuahia', 'abakaliki', 'ado-ekiti', 'osogbo',
  'minna', 'bauchi', 'gombe', 'katsina', 'lekki', 'ikeja', 'victoria-island', 'ikoyi', 'surulere',
];
const OTHER_CITY = new RegExp(`-in-(?:${OTHER_CITIES.join('|')})(?:-[a-z0-9]+)*$`, 'i');
export const isOtherCityUrl = (u: string) => OTHER_CITY.test(u.split('?')[0].replace(/\/$/, ''));

export function parseLocs(xml: string): string[] {
  const out: string[] = [];
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) out.push(m[1]);
  return out;
}

export const isSitemapIndex = (xml: string) => /<sitemapindex/i.test(xml);

// Only new request URLs (not already in leads.source_url), capped per run.
export function newRequestUrls(
  all: string[],
  known: Set<string>,
  limit = MAX_PAGES_PER_RUN,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of all) {
    if (!REQUEST_PATH.test(u) || known.has(u) || seen.has(u) || isOtherCityUrl(u)) continue;
    seen.add(u);
    out.push(u);
    if (out.length >= limit) break;
  }
  return out;
}

// fetchText is injected so this stays testable. One level of sitemap index.
export async function readSitemapUrls(
  root: string,
  fetchText: (url: string) => Promise<string>,
): Promise<string[]> {
  const xml = await fetchText(root);
  if (!isSitemapIndex(xml)) return parseLocs(xml);
  const urls: string[] = [];
  for (const child of parseLocs(xml)) urls.push(...parseLocs(await fetchText(child)));
  return urls;
}
