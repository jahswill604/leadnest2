// ASSUMPTION: request pages have "request" in the path. Check against the
// real sitemap in chunk 26 and change REQUEST_PATH if needed.
export const REQUEST_PATH = /\/requests?\//i;
export const MAX_PAGES_PER_RUN = 60;

export function parseLocs(xml: string): string[] {
  const out: string[] = [];
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) out.push(m[1]);
  return out;
}

export const isSitemapIndex = (xml: string) => /<sitemapindex/i.test(xml);

// Only new request URLs (not already in leads.source_url), capped per run.
// Feature 038: no city filter here. Every city is read and stored; the feed filters by city.
export function newRequestUrls(
  all: string[],
  known: Set<string>,
  limit = MAX_PAGES_PER_RUN,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of all) {
    if (!REQUEST_PATH.test(u) || known.has(u) || seen.has(u)) continue;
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
