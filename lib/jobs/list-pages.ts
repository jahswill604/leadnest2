// Feature 133b. Helpers for pages the normal job search opens. Pure functions: no database, no network, so they can be tested.
import { allowedUrl } from './judge';

/** True for pages that list or search jobs (a search result, a category page, a home page) instead of describing ONE job. */
export function isListPage(url: string): boolean {
  let u: URL;
  try { u = new URL(url); } catch { return false; }
  const path = u.pathname.replace(/\/+$/, '');
  if (!path) return true; // a home page
  if (/SRCH_/i.test(path)) return true; // Glassdoor search pages
  if (/[?&](q|query|keyword|keywords|search|searchtext)=/i.test(u.search)) return true; // a search result
  if (/(^|[/-])jobs-in-/i.test(path)) return true;
  const last = path.split('/').pop() ?? '';
  if (/^(jobs|careers|vacancies|search|jobs-search)$/i.test(last)) return true;
  // "entry-level-data-analyst-jobs-nigeria": the last part ends in "jobs" (and a place) and has no id number
  return /(^|-)jobs(-[a-z]+)*$/i.test(last) && !/\d/.test(last);
}

/** The links on a list page that look like ONE job each (so they can be opened without asking the AI). Same rules as the normal search: no LinkedIn or Indeed. */
export function jobLinksFrom(page: string, from: string, max = 10): string[] {
  const out: string[] = [];
  const seen = new Set<string>([from]);
  for (const m of page.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
    const link = (m[1] ?? '').replace(/[.,;]+$/, '');
    if (!link || seen.has(link)) continue;
    seen.add(link);
    let path = '';
    try { path = new URL(link).pathname; } catch { continue; }
    if (!allowedUrl(link) || isListPage(link)) continue;
    if (!/(job|vacanc|career|opening|position|recruit|hiring)/i.test(path)) continue;
    if (!/\d/.test(path) && path.split('/').filter(Boolean).length < 2) continue;
    out.push(link);
    if (out.length >= max) break;
  }
  return out;
}

/** What is sent to the AI: the start of the page, plus (when the page is long) the later lines that mention a date, so the posting date is not cut off. */
export function excerpt(page: string, max = 9000): string {
  if (page.length <= max) return page;
  const head = page.slice(0, 6000);
  const lines = page.slice(6000).split('\n').filter((l) => /(posted|published|date|deadline|closing|expires|\bago\b|\b20\d\d\b)/i.test(l)).map((l) => l.slice(0, 200));
  let tail = '';
  for (const l of lines) {
    if (head.length + tail.length + l.length + 1 > max - 20) break;
    tail += `${l}\n`;
  }
  return tail ? `${head}\n...\n${tail}` : head;
}
