// Plain Firecrawl REST call. One page as markdown, main content only. Server only.
export async function scrapeMarkdown(url: string, maxAgeMs = 3_600_000): Promise<string> {
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key) throw new Error('FIRECRAWL_API_KEY is not set');
  const res = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, formats: ['markdown'], onlyMainContent: true, maxAge: maxAgeMs }),
  });
  if (!res.ok) throw new Error(`Firecrawl ${res.status} for ${url}`);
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
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key) throw new Error('FIRECRAWL_API_KEY is not set');
  const res = await fetch('https://api.firecrawl.dev/v2/scrape', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      alexandria: { provider: 'x-com', capability: 'posts/search', options: { query, limit, from_date: fromDate, to_date: toDate } },
    }),
  });
  if (!res.ok) throw new Error(`Firecrawl x-com ${res.status}`);
  const json: unknown = await res.json();
  const cost = isObj(json) && typeof json.creditsCost === 'number' ? json.creditsCost : 30;
  return { posts: findPosts(json), credits: cost };
}
