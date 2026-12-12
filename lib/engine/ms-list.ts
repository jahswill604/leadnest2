// Feature 070a: gets the Market Square list. The old reader fetched the sitemap with a bare fetch(), read only plain <loc> tags,
// and gave no reason when it found nothing. This one:
//  1. reads the sitemap with browser-like headers, and through Firecrawl when the direct read is blocked or empty;
//  2. reads sitemap indexes newest part first, and keeps only pages recent enough to matter (lastmod, see ms-calc.ts);
//  3. logs every count (addresses, request-shaped, not saved yet, recent), and the first addresses when none fit the pattern;
//  4. when the sitemap gives nothing, asks Firecrawl for the links on the site's own list pages (at most once per 20 minutes).
import { post, AllKeysSpentError } from './firecrawl';
import { recordCredits } from './budget';
import { REQUEST_PATH, isSitemapIndex } from './sitemap';
import { parseEntries, pickNew, byNewest, type Entry } from './ms-calc';

const ROOT = 'https://marketsquare.africa';
const SITEMAP_URL = `${ROOT}/sitemap.xml`;
const INDEX_PAGES = [`${ROOT}/requests`, `${ROOT}/`];
const MAX_CHILDREN = 30;
const MAX_FC_CHILDREN = 4;
const CACHE_MS = 5 * 60_000;
const INDEX_EVERY_MS = 20 * 60_000;
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; LeadNestBot/1.0)',
  Accept: 'application/xml,text/xml,text/html;q=0.9,*/*;q=0.8',
};

type Say = (m: string) => unknown;
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

// Kept between rounds on the same server instance, so the sitemap is not read every 30 seconds.
let cache: { at: number; entries: Entry[] } | null = null;
let indexAt = 0;
let pending: string[] = [];

async function direct(url: string): Promise<{ status: number; body: string }> {
  const res = await fetch(url, { headers: HEADERS, cache: 'no-store', signal: AbortSignal.timeout(15_000) });
  return { status: res.status, body: await res.text() };
}

async function viaFirecrawl(url: string): Promise<string> {
  const res = await post('/v2/scrape', { url, formats: ['rawHtml'], maxAge: 0 });
  if (!res.ok) throw new Error(`Firecrawl ${res.status} for ${url}`);
  const json = (await res.json()) as { data?: { rawHtml?: string; markdown?: string } };
  await recordCredits('websites', 1);
  return json.data?.rawHtml ?? json.data?.markdown ?? '';
}

/** Direct first; when that is blocked or holds no addresses, Firecrawl (1 credit) if allowed. */
async function getXml(url: string, allowFirecrawl: boolean, say: Say): Promise<{ xml: string; viaFc: boolean }> {
  let why = '';
  try {
    const r = await direct(url);
    if (r.status >= 200 && r.status < 300 && /<loc[\s>]|&lt;loc&gt;/i.test(r.body)) return { xml: r.body, viaFc: false };
    why = `HTTP ${r.status}, ${r.body.length} characters, no addresses in it. It starts: ${r.body.replace(/\s+/g, ' ').slice(0, 80)}`;
  } catch (e) {
    why = msg(e);
  }
  await say(`Market Square: the direct read of ${url} gave nothing (${why}).`);
  if (!allowFirecrawl) return { xml: '', viaFc: false };
  await say('Market Square: reading it through Firecrawl instead (1 credit).');
  return { xml: await viaFirecrawl(url), viaFc: true };
}

async function readEntries(say: Say): Promise<Entry[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.entries;
  const root = await getXml(SITEMAP_URL, true, say);
  let entries = parseEntries(root.xml);
  if (isSitemapIndex(root.xml) || (entries.length > 0 && entries.every((e) => /\.xml(\?.*)?$/i.test(e.loc)))) {
    const kids = entries.filter((e) => !/\.gz(\?.*)?$/i.test(e.loc)).sort(byNewest).slice(0, MAX_CHILDREN);
    await say(`Market Square: the sitemap has ${entries.length} parts, reading the newest ${kids.length}.`);
    entries = [];
    let fc = 0;
    for (const k of kids) {
      try {
        const part = await getXml(k.loc, fc < MAX_FC_CHILDREN, say);
        if (part.viaFc) fc += 1;
        entries.push(...parseEntries(part.xml));
      } catch (e) {
        if (e instanceof AllKeysSpentError) throw e;
        await say(`Market Square: part ${k.loc} could not be read (${msg(e)}).`);
      }
    }
  }
  if (entries.length) cache = { at: Date.now(), entries };
  return entries;
}

/** The links on the site's own list pages, kept when they look like request pages. 1 credit per page. */
async function fromIndexPages(known: Set<string>, say: Say): Promise<string[]> {
  const out = new Set<string>();
  for (const page of INDEX_PAGES) {
    try {
      const res = await post('/v2/scrape', { url: page, formats: ['links'], maxAge: 0 });
      if (!res.ok) { await say(`Market Square: the list page ${page} answered ${res.status}.`); continue; }
      const json = (await res.json()) as { data?: { links?: unknown } };
      await recordCredits('websites', 1);
      const raw = json.data?.links;
      const links: unknown[] = Array.isArray(raw) ? raw : [];
      for (const l of links) {
        const u = typeof l === 'string' ? l : typeof (l as { url?: unknown } | null)?.url === 'string' ? (l as { url: string }).url : '';
        const clean = u.split('#')[0];
        if (clean.startsWith(ROOT) && REQUEST_PATH.test(clean) && !known.has(clean)) out.add(clean);
      }
    } catch (e) {
      if (e instanceof AllKeysSpentError) throw e;
      await say(`Market Square: the list page ${page} failed (${msg(e)}).`);
    }
  }
  await say(`Market Square: the list pages gave ${out.size} request addresses not saved yet.`);
  return [...out];
}

/** All Market Square request pages still to read, newest first. Never throws except when every Firecrawl key is used up. */
export async function listMarketSquare(known: Set<string>, now: Date, say: Say): Promise<string[]> {
  let entries: Entry[] = [];
  try {
    entries = await readEntries(say);
  } catch (e) {
    if (e instanceof AllKeysSpentError) throw e;
    await say(`Market Square: the sitemap could not be read (${msg(e)}).`);
  }
  const r = pickNew(entries, known, now);
  await say(`Market Square sitemap: ${r.total} addresses, ${r.matched} look like requests, ${r.unknown} not saved yet, ${r.urls.length} recent enough to read.`);
  if (r.total > 0 && r.matched === 0) {
    await say(`Market Square: no address fits the request pattern ${REQUEST_PATH}. First addresses: ${entries.slice(0, 3).map((e) => e.loc).join(' | ')}`);
  }
  pending = pending.filter((u) => !known.has(u));
  const merged = [...new Set([...r.urls, ...pending])];
  if (merged.length) return merged;
  if (Date.now() - indexAt < INDEX_EVERY_MS) return [];
  indexAt = Date.now();
  pending = await fromIndexPages(known, say);
  return pending;
}
