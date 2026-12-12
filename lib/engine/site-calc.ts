// Feature 064: plain rules for AI-suggested websites. No database, no network.
import { phoneInText } from './social';

const BLOCKED = /(^|\.)(facebook|instagram|tiktok|twitter|x|reddit|linkedin|youtube|whatsapp|google|bing|yahoo|wikipedia|marketsquare)\./i;

/** A bare domain such as example.com.ng, or null when the text is not one or is a site that is covered elsewhere. */
export function cleanDomain(raw: unknown): string | null {
  const d = String(raw ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#\s]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && d.length <= 60 && !BLOCKED.test(d) ? d : null;
}

/** Reads the model's answer {"sites":[...]} into unique clean domains. */
export function parseSites(text: string | null | undefined): string[] {
  const json = text?.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return [];
  try {
    const v = (JSON.parse(json) as { sites?: unknown }).sites;
    if (!Array.isArray(v)) return [];
    return [...new Set(v.map(cleanDomain).filter((d): d is string => d !== null))];
  } catch { return []; }
}

const PLACE = /port\s*harcourt|\bPH\b|\bphc\b|rivers state/i;

/** Text blocks of a page that name Port Harcourt and hold a phone number. Each is a possible request. */
export function leadBlocks(markdown: string, max = 12): string[] {
  const out: string[] = [];
  for (const raw of markdown.split(/\n\s*\n|\n(?=#{1,4} )/)) {
    const t = raw.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
    if (t.length < 40 || t.length > 900 || !PLACE.test(t) || !phoneInText(t)) continue;
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

/** A stable unique address for one block, so the same block is never saved twice. */
export function blockUrl(pageUrl: string, text: string): string {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return `${pageUrl.split('#')[0]}#${(h >>> 0).toString(16)}`;
}
