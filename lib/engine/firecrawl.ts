// Plain Firecrawl REST calls. One page as markdown, main content only. Server only.
// Every call goes through post(), which uses the key pool (feature 033) and counts credits (feature 034).

export class AllKeysSpentError extends Error {}
/** Feature 051: thrown only when Firecrawl read the page and the page itself answered 404 or 410. */
export class PageGoneError extends Error {}

const REQUEST_TIMEOUT_MS = 25_000; // feature 053: a hung Firecrawl call must fail fast, not freeze the step until the 60 second cut-off

// Feature 063: exported so other platforms and AI-suggested sites use the same key pool.
export async function post(path: '/v1/scrape' | '/v2/scrape' | '/v2/search', body: unknown): Promise<Response> {
  const ks = await import('./key-state'); // loaded here so the helpers below stay testable without a database
  const { pool, usable } = await ks.keysToTry();
  let busy = 0;
  for (const k of usable) {
    const res = await fetch(`https://api.firecrawl.dev${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${k.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (res.status === 402 || res.status === 401) { await ks.markSpent(k); continue; } // out of credits, or a bad key: next key
    if (res.status === 429) { busy += 1; continue; } // over this key's per-minute limit: next key, not marked spent
    return res;
  }
  if (busy > 0) throw new Error(`Firecrawl per-minute limit on ${busy} key(s), try again shortly`);
  await ks.pauseAllSpent(pool.length);
  throw new AllKeysSpentError('All Firecrawl keys are used up');
}

/** Adds to today's count for a source. Loaded lazily like key-state. */
async function count(source: 'websites' | 'social', credits: number) {
  try {
    await (await import('./budget')).recordCredits(source, credits);
  } catch (e) {
    console.error('credit count failed', e);
  }
}

interface PageRead { status: number; body: string; markdown: string | null; pageStatus: number | null }

// Feature 051b: Firecrawl removed /v1/scrape (it answers 410 ENDPOINT_REMOVED), so pages are read with /v2/scrape.
async function readPage(url: string, maxAgeMs: number): Promise<PageRead> {
  const res = await post('/v2/scrape', { url, formats: ['markdown'], onlyMainContent: true, maxAge: maxAgeMs });
  if (!res.ok) {
    const body = (await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200);
    return { status: res.status, body, markdown: null, pageStatus: null };
  }
  const json = (await res.json()) as { data?: { markdown?: string; metadata?: { statusCode?: number } } };
  return { status: res.status, body: '', markdown: json.data?.markdown ?? '', pageStatus: json.data?.metadata?.statusCode ?? null };
}

const looksGone = (r: PageRead) =>
  !/ENDPOINT_REMOVED/.test(r.body) && (r.status === 404 || r.status === 410 || r.pageStatus === 404 || r.pageStatus === 410);

/**
 * Feature 051: a Firecrawl HTTP 404 or 410 is NOT proof the page is deleted (on 2026-12-12 live pages were blacklisted
 * because /v1/scrape had been removed and answered 410). On a 404 or 410 the page is asked for once more as a live copy
 * (maxAge 0). Only the page's own status 404 or 410 in a successful read raises PageGoneError.
 * Any other failure throws a normal error that carries Firecrawl's answer, so the live log shows the real cause.
 */
export async function scrapeMarkdown(url: string, maxAgeMs = 3_600_000): Promise<string> {
  let r = await readPage(url, maxAgeMs);
  if (looksGone(r)) r = await readPage(url, 0);
  if (r.markdown === null) throw new Error(`Firecrawl ${r.status} for ${url}: ${r.body || 'no body'}`);
  await count('websites', 1);
  if (r.pageStatus === 404 || r.pageStatus === 410) throw new PageGoneError(`Page answered ${r.pageStatus}: ${url}`);
  return r.markdown;
}

// ---- X posts through Firecrawl Alexandria (feature 031) ----
// description is the poster's bio (feature 053): a bio that sells or lists things marks a seller account.
export interface XPost { id: string; username: string; url: string; text: string; created_at: string; description?: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isPost = (v: unknown): v is XPost =>
  isObj(v) && ['id', 'username', 'url', 'text', 'created_at'].every((k) => typeof v[k] === 'string');

/**
 * Finds the posts wherever the response nests them. Feature 039: the real response is
 * { data: { alexandria: [ { data: { data: [posts] } } ] } }, which the first version could not read (it found 0 posts).
 * So this now walks the whole response and takes the first array that holds posts.
 */
export function findPosts(json: unknown, depth = 0): XPost[] {
  if (depth > 8) return [];
  if (Array.isArray(json)) {
    const hits = json.filter(isPost);
    return hits.length ? hits : json.flatMap((v) => findPosts(v, depth + 1));
  }
  if (!isObj(json)) return [];
  return Object.values(json).flatMap((v) => findPosts(v, depth + 1));
}

// Billing page: x.com lookups cost 5 credits. Used only when the response says nothing about its cost.
export const X_COST_FALLBACK = 5;

/** The credit cost the response reports, at the top or under data; null when it reports none. */
export function reportedCost(json: unknown): number | null {
  if (!isObj(json)) return null;
  if (typeof json.creditsCost === 'number') return json.creditsCost;
  if (isObj(json.data) && typeof json.data.creditsCost === 'number') return json.data.creditsCost;
  return null;
}

/** One X post search. Cost is read from the response (real call on 2026-12-12 reported creditsCost 0 with free credits). */
export async function searchXPosts(query: string, fromDate: string, toDate: string, limit = 10) {
  const res = await post('/v2/scrape', {
    alexandria: { provider: 'x-com', capability: 'posts/search', options: { query, limit, from_date: fromDate, to_date: toDate } },
  });
  if (!res.ok) throw new Error(`Firecrawl x-com ${res.status}`);
  const json: unknown = await res.json();
  const cost = reportedCost(json) ?? X_COST_FALLBACK;
  await count('social', cost);
  const posts = findPosts(json);
  // When nothing is found, keep a short hint of the response shape so the live log can show it.
  // Owner request 2026-12-12: also the first 300 characters of what Firecrawl actually answered, to see why a search is empty.
  const shape = posts.length || !isObj(json) ? '' : `response keys: ${Object.keys(json).join(', ')}${isObj(json.data) ? ` / data: ${Object.keys(json.data).join(', ')}` : ''} / body: ${JSON.stringify(isObj(json.data) ? (json.data.alexandria ?? json.data) : json).slice(0, 300)}`;
  return { posts, credits: cost, shape };
}

// ---- Web search (feature 060): used once a week to read how people word requests. Costs about 2 credits per 10 results. ----
export const SEARCH_COST_FALLBACK = 2;
export interface WebHit { title: string; url: string; description: string }

/** Pulls { title, url, description } hits out of a /v2/search answer (results sit under data.web, or data when it is a list). */
export function findWebHits(json: unknown): WebHit[] {
  if (!isObj(json)) return [];
  const d = json.data;
  const list = Array.isArray(d) ? d : isObj(d) && Array.isArray(d.web) ? d.web : [];
  return list.filter(isObj).map((h) => ({ title: String(h.title ?? ''), url: String(h.url ?? ''), description: String(h.description ?? h.snippet ?? '') })).filter((h) => h.url);
}

export async function searchWeb(query: string, limit = 5) {
  const res = await post('/v2/search', { query, limit, sources: ['web'] });
  if (!res.ok) throw new Error(`Firecrawl search ${res.status}`);
  const json: unknown = await res.json();
  const cost = reportedCost(json) ?? SEARCH_COST_FALLBACK;
  await count('social', cost);
  return { hits: findWebHits(json), credits: cost };
}
