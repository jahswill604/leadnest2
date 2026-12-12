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

/** Finds the posts array wherever the response nests it (single call or batch shape). */
export function findPosts(json: unknown): XPost[] {
  if (!isObj(json)) return [];
  const d = json.data;
  const inner = Array.isArray(d) ? d : isObj(d) && Array.isArray(d.data) ? d.data : null;
  if (inner) return inner.filter(isPost);
  const first = Array.isArray(json.results) ? json.results[0] : null;
  return isObj(first) ? findPosts(first) : [];
}

/** One X post search. Real cost per call is read from the response (docs say 30 credits, the tool showed 3). */
export async function searchXPosts(query: string, fromDate: string, toDate: string, limit = 10) {
  const res = await post('/v2/scrape', {
    alexandria: { provider: 'x-com', capability: 'posts/search', options: { query, limit, from_date: fromDate, to_date: toDate } },
  });
  if (!res.ok) throw new Error(`Firecrawl x-com ${res.status}`);
  const json: unknown = await res.json();
  const cost = isObj(json) && typeof json.creditsCost === 'number' ? json.creditsCost : 30;
  await count('social', cost);
  return { posts: findPosts(json), credits: cost };
}
