// Feature 063: public post search on other platforms through Firecrawl Alexandria (all four checked live on 2026-12-12).
// Reddit 1 credit, Instagram reels 1, TikTok 1 (30 rows), Facebook 30 credits per search (anyapi, loose matching).
import { post, reportedCost } from './firecrawl';

export type Platform = 'reddit' | 'instagram' | 'tiktok' | 'facebook';
export interface OtherPost { url: string; text: string; name: string; profile: string; postedAt: string | null }
export const PLATFORM_COST: Record<Platform, number> = { reddit: 1, instagram: 1, tiktok: 1, facebook: 30 };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const iso = (v: unknown): string | null => { const t = Date.parse(str(v)); return Number.isNaN(t) ? null : new Date(t).toISOString(); };
const fromSeconds = (v: unknown): string | null => { const n = Number(v); return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : null; };

/** The first array stored under `key` anywhere in the answer (the nesting differs per provider). */
export function findList(json: unknown, key: string, depth = 0): unknown[] {
  if (depth > 8) return [];
  if (Array.isArray(json)) {
    for (const v of json) { const r = findList(v, key, depth + 1); if (r.length) return r; }
    return [];
  }
  if (!isObj(json)) return [];
  if (Array.isArray(json[key])) return json[key] as unknown[];
  for (const v of Object.values(json)) { const r = findList(v, key, depth + 1); if (r.length) return r; }
  return [];
}
const rows = (json: unknown, key: string): Obj[] => findList(json, key).filter(isObj);

export function redditPosts(json: unknown): OtherPost[] {
  return rows(json, 'posts').map((r) => {
    const link = str(r.permalink);
    const author = str(r.author);
    return {
      url: link ? `https://www.reddit.com${link}` : str(r.url),
      text: [str(r.title), str(r.selftext) || str(r.body)].filter(Boolean).join('. '),
      name: author,
      profile: author ? `https://www.reddit.com/user/${author}` : '',
      postedAt: fromSeconds(r.created_utc ?? r.created),
    };
  }).filter((p) => p.url && p.text);
}

export function facebookPosts(json: unknown): OtherPost[] {
  return rows(json, 'items').map((r) => ({
    url: str(r.url), text: str(r.text), name: str(r.authorName), profile: str(r.authorUrl), postedAt: fromSeconds(r.createdUtc),
  })).filter((p) => p.url && p.text);
}

export function tiktokPosts(json: unknown): OtherPost[] {
  return rows(json, 'search_item_list').map((r) => {
    const a = isObj(r.author) ? r.author : {};
    const uid = str(a.unique_id) || str(a.uniqueId);
    return {
      url: str(r.url) || (uid && r.aweme_id ? `https://www.tiktok.com/@${uid}/video/${str(r.aweme_id)}` : ''),
      text: str(r.desc), name: uid, profile: uid ? `https://www.tiktok.com/@${uid}` : '',
      postedAt: fromSeconds(r.create_time) ?? iso(r.create_time_utc),
    };
  }).filter((p) => p.url && p.text);
}

export function instagramPosts(json: unknown): OtherPost[] {
  return rows(json, 'reels').map((r) => {
    const o = isObj(r.owner) ? r.owner : {};
    const u = str(o.username);
    return { url: str(r.url), text: str(r.caption), name: u, profile: u ? `https://www.instagram.com/${u}/` : '', postedAt: iso(r.taken_at) };
  }).filter((p) => p.url && p.text);
}

function call(p: Platform, query: string, from: string, to: string) {
  switch (p) {
    case 'reddit': return { provider: 'scrapecreators', capability: 'reddit/search-posts', options: { query, sort: 'relevance', timeframe: 'week', trim: true } };
    case 'instagram': return { provider: 'scrapecreators', capability: 'instagram/search-reels', options: { query, date_posted: 'last-week' } };
    case 'tiktok': return { provider: 'scrapecreators', capability: 'tiktok/search-videos', options: { query, date_posted: 'this-week', trim: true } };
    case 'facebook': return { provider: 'anyapi', capability: 'facebook/search-posts', options: { query, location: 'Port Harcourt, Nigeria', startDate: from, endDate: to, limit: 10 } };
  }
}

/** One search. Credits are read from the answer (fallback: the price seen in the live test) and counted as social credits. */
export async function searchPlatform(p: Platform, query: string, from: string, to: string) {
  const res = await post('/v2/scrape', { alexandria: call(p, query, from, to) });
  if (!res.ok) throw new Error(`Firecrawl ${p} ${res.status}`);
  const json: unknown = await res.json();
  const first = findList(json, 'alexandria')[0];
  if (isObj(first) && first.error) throw new Error(`${p}: ${JSON.stringify(first.error).slice(0, 160)}`);
  const credits = reportedCost(json) ?? PLATFORM_COST[p];
  try { await (await import('./budget')).recordCredits('social', credits); } catch (e) { console.error('credit count failed', e); }
  const posts = p === 'reddit' ? redditPosts(json) : p === 'facebook' ? facebookPosts(json) : p === 'tiktok' ? tiktokPosts(json) : instagramPosts(json);
  return { posts, credits };
}
