// Feature 070b: pure helpers for the deep web search (no network, no database).
import { freshDays } from './freshness';

/** Hosts searched one by one. '' means an open search over every public page. */
export const DEEP_HOSTS = ['facebook.com', 'instagram.com', 'tiktok.com', 'nairaland.com', 'threads.net', 'linkedin.com', ''];

/** Social walls: the page itself cannot be read without a login, so only the search snippet is used. */
export const WALL = /(^|\.)(facebook|instagram|tiktok|threads|linkedin)\.(com|net)$/;
/** Hosts other searches already cover. */
export const SKIP = /(^|\.)(marketsquare\.africa|x\.com|twitter\.com)$/;

/** Things people ask for; each makes an open search of its own, so the search reaches many different sites. */
export const DEEP_ITEMS = ['rent apartment', 'phone', 'generator', 'car', 'caterer', 'plumber', 'electrician', 'laptop', 'event hall', 'photographer'];

export function queryFor(host: string, phrase: string, city: string, item = ''): string {
  return host ? `site:${host} "${phrase}" "${city}"` : `"${phrase}" "${city}" ${item || 'Nigeria'}`;
}

const NOT_A_SOURCE = /(^|\.)(wikipedia|google|youtube|pinterest|reddit|medium|quora|jiji|olx|konga|jumia)\.[a-z.]+$/;
/** A domain worth saving as a new website source: not a social wall, not covered already, not a giant. */
export function discoverable(domain: string): boolean {
  return !!domain && domain.includes('.') && !WALL.test(domain) && !SKIP.test(domain) && !NOT_A_SOURCE.test(domain);
}

export function hostOf(url: string): string {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
}

/** The host a query is limited to, or '' for an open query. */
export function queryHost(query: string): string {
  return query.match(/^site:(\S+) /)?.[1] ?? '';
}

/** A hit counts when it is on the searched host (or a subdomain), and is not a host other searches cover. */
export function hitOk(url: string, host: string): boolean {
  const h = hostOf(url);
  if (!h || SKIP.test(h)) return false;
  return !host || h === host || h.endsWith(`.${host}`);
}

/** Google-style time filter that follows the one freshness setting. */
export function tbsFor(now: Date): string {
  const d = freshDays(now);
  return d <= 1 ? 'qdr:d' : d < 7 ? `qdr:d${d}` : d === 7 ? 'qdr:w' : 'qdr:m';
}
