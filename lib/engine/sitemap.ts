export const SITEMAP_URL = "https://marketsquare.africa/sitemap.xml";
export const MAX_AGE_DAYS = 28;
export const MAX_PAGES_PER_RUN = 60; // hard cap, see handoff rule 22

export interface SitemapEntry {
  url: string;
  lastmod: string | null;
}

/** Pull request-page URLs (and lastmod) out of the sitemap XML. */
export function parseSitemap(xml: string): SitemapEntry[] {
  const out: SitemapEntry[] = [];
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>(.*?)<\/loc>/.exec(m[1])?.[1]?.trim();
    if (!loc || !loc.includes("/requests/")) continue;
    out.push({ url: loc, lastmod: /<lastmod>(.*?)<\/lastmod>/.exec(m[1])?.[1] ?? null });
  }
  return out;
}

/** New pages only: not already stored, not older than 28 days, newest first, capped. */
export function pickNewPages(
  entries: SitemapEntry[],
  known: Set<string>,
  now: Date,
  cap = MAX_PAGES_PER_RUN,
): string[] {
  const cutoff = now.getTime() - MAX_AGE_DAYS * 86_400_000;
  return entries
    .filter((e) => !known.has(e.url))
    .filter((e) => !e.lastmod || Date.parse(e.lastmod) >= cutoff)
    .sort((a, b) => Date.parse(b.lastmod ?? "") - Date.parse(a.lastmod ?? "") || 0)
    .slice(0, cap)
    .map((e) => e.url);
}

/** One gentle request for the sitemap. */
export async function fetchSitemap(): Promise<SitemapEntry[]> {
  const res = await fetch(SITEMAP_URL, { headers: { "User-Agent": "LeadNestBot/1.0 (daily, public pages)" } });
  if (!res.ok) throw new Error(`sitemap ${res.status}`);
  return parseSitemap(await res.text());
}
