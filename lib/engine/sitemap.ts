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
  const urls: string[] = [];
  if (!isSitemapIndex(xml)) urls.push(...parseLocs(xml));
  else for (const child of parseLocs(xml)) urls.push(...parseLocs(await fetchText(child)));
  // Feature 069: a blocked or broken sitemap used to read as "nothing new, every listing is already saved".
  if (!urls.length) throw new Error(`The sitemap gave no addresses (blocked or changed). It starts: ${xml.replace(/\s+/g, ' ').slice(0, 80)}`);
  return urls;
}
