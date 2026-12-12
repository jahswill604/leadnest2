// Feature 070a: pure helpers for reading the Market Square list (no network, no database, so they are testable).
// Why: the sitemap reader only understood plain <loc> tags (a CDATA address or an escaped sitemap read as "nothing new"), ignored <lastmod>
// (so old pages were read before new ones), and never said WHY it found nothing. These helpers parse every common shape and count each step.
import { REQUEST_PATH } from './sitemap';
import { freshDays } from './freshness';

export interface Entry { loc: string; lastmod: string | null }

const unwrap = (s: string) => s.replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '').replace(/&amp;/g, '&').trim();

/** Every <url> or <sitemap> block with its address and (when given) its last change. Also reads a sitemap that arrives HTML-escaped. */
export function parseEntries(xml: string): Entry[] {
  const text = !/<loc[\s>]/i.test(xml) && /&lt;loc&gt;/i.test(xml) ? xml.replace(/&lt;/g, '<').replace(/&gt;/g, '>') : xml;
  const out: Entry[] = [];
  for (const block of text.match(/<(url|sitemap)\b[\s\S]*?<\/\1>/gi) ?? []) {
    const loc = block.match(/<loc>\s*([\s\S]*?)\s*<\/loc>/i)?.[1];
    if (!loc) continue;
    const lm = block.match(/<lastmod>\s*([\s\S]*?)\s*<\/lastmod>/i)?.[1];
    const t = lm ? Date.parse(unwrap(lm)) : NaN;
    out.push({ loc: unwrap(loc), lastmod: Number.isNaN(t) ? null : new Date(t).toISOString() });
  }
  if (!out.length) for (const m of text.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)) out.push({ loc: unwrap(m[1]), lastmod: null });
  return out;
}

/** Newest first; entries without a date go last. */
export function byNewest(a: Entry, b: Entry): number {
  if (a.lastmod === b.lastmod) return 0;
  if (!a.lastmod) return 1;
  if (!b.lastmod) return -1;
  return a.lastmod < b.lastmod ? 1 : -1;
}

/**
 * From all sitemap entries: the request pages not saved yet and recent enough to matter, newest first.
 * A page whose last change is older than the freshness window (plus 12 hours of slack) cannot be a fresh post, so it is not read.
 */
export function pickNew(entries: Entry[], known: Set<string>, now: Date) {
  const cutoff = now.getTime() - (freshDays(now) * 24 + 12) * 3_600_000;
  const matched = entries.filter((e) => REQUEST_PATH.test(e.loc));
  const seen = new Set<string>();
  const unknown = matched.filter((e) => {
    if (known.has(e.loc) || seen.has(e.loc)) return false;
    seen.add(e.loc);
    return true;
  });
  const recent = unknown.filter((e) => !e.lastmod || Date.parse(e.lastmod) >= cutoff).sort(byNewest);
  return { total: entries.length, matched: matched.length, unknown: unknown.length, urls: recent.map((e) => e.loc) };
}
