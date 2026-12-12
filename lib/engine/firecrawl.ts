// Plain Firecrawl REST calls. One page as markdown, main content only. Server only.
// Every call goes through post(), which uses the key pool (feature 033) and counts credits (feature 034).

export class AllKeysSpentError extends Error {}

async function post(path: '/v1/scrape' | '/v2/scrape', body: unknown): Promise<Response> {
  const ks = await import('./key-state'); // loaded here so the helpers below stay testable without a database
  const { pool, usable } = await ks.keysToTry();
  let busy = 0;
  for (const k of usable) {
    const res = await fetch(`https://api.firecrawl.dev${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${k.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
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

export async function scrapeMarkdown(url: string, maxAgeMs = 3_600_000): Promise<string> {
  const res = await post('/v1/scrape', { url, formats: ['markdown'], onlyMainContent: true, maxAge: maxAgeMs });
  if (!res.ok) throw new Error(`Firecrawl ${res.status} for ${url}`);
  await count('websites', 1);
  const json = (await res.json()) as { data?: { markdown?: string } };
  return json.data?.markdown ?? '';
}

// ---- X posts through Firecrawl Alexandria (feature 031) ----
export interface XPost { id: string; username: string; url: string; text: string; created_at: string }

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
  const shape = posts.length || !isObj(json) ? '' : `response keys: ${Object.keys(json).join(', ')}${isObj(json.data) ? ` / data: ${Object.keys(json.data).join(', ')}` : ''}`;
  return { posts, credits: cost, shape };
}
