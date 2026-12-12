// Feature 070b: pure helpers for the deep web search (no network, no database).
import { freshDays } from './freshness';

/** Hosts searched one by one. '' means an open search over every public page. */
export const DEEP_HOSTS = ['facebook.com', 'instagram.com', 'tiktok.com', 'nairaland.com', 'threads.net', 'linkedin.com', ''];

/** Social walls: the page itself cannot be read without a login, so only the search snippet is used. */
export const WALL = /(^|\.)(facebook|instagram|tiktok|threads|linkedin)\.(com|net)$/;
/** Hosts other searches already cover. */
export const SKIP = /(^|\.)(marketsquare\.africa|x\.com|twitter\.com)$/;

export function queryFor(host: string, phrase: string, city: string): string {
  return host ? `site:${host} "${phrase}" "${city}"` : `"${phrase}" "${city}" Nigeria`;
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
  return d <= 1 ? 'qdr:d' : d <= 7 ? 'qdr:w' : 'qdr:m';
}
