// Feature 063: public post search on other platforms through Firecrawl Alexandria (all four checked live on 2026-12-12).
// Reddit 1 credit, Instagram reels 1, TikTok 1 (30 rows), Facebook 30 credits per search (anyapi, loose matching).
// Feature 068: (1) a provider "not_found" answer means "no posts for this search", not a failure (Instagram answered 404 for every
// empty search, which the engine counted as an error and retried forever). (2) Instagram reel captions are adverts, news and vlogs,
// never personal requests; the real buyer signal is in the public comments under the reels, which come in the same answer for free.
// Feature 069: Instagram and TikTok get plain keywords (quoted phrases came back empty); short buyer comments are kept.
import { post, reportedCost } from './firecrawl';
import { BUYER_COMMENT } from './social';

export type Platform = 'reddit' | 'instagram' | 'tiktok' | 'facebook';
export interface OtherPost {
  url: string; text: string; name: string; profile: string; postedAt: string | null;
  /** The search already tied this post to Port Harcourt (an Instagram comment under a Port Harcourt reel). */
  cityKnown?: boolean;
  /** Short note about where the text came from, added to the stored lead so the AI and the user see what was asked about. */
  context?: string;
}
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

/** True when the provider's error only says it found nothing (ScrapeCreators: {"code":"not_found","status":404}). */
export function isEmptyAnswer(error: unknown): boolean {
  return isObj(error) && (error.code === 'not_found' || Number(error.status) === 404);
}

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

const PH_CAPTION = /port\s*-?\s*har?court|\bphc\b|#ph\b|rivers state/i; // vendors often write "Porthacourt"
const MIN_COMMENT_CHARS = 14; // "nice" or an emoji is not a request

/**
 * Instagram reels. Each reel gives its caption, then its public comments (same answer, no extra credit). A comment becomes a
 * candidate only under a reel whose caption names Port Harcourt; the reel owner's own replies are skipped.
 */
export function instagramPosts(json: unknown): OtherPost[] {
  const out: OtherPost[] = [];
  for (const r of rows(json, 'reels')) {
    const o = isObj(r.owner) ? r.owner : {};
    const u = str(o.username);
    const url = str(r.url);
    const caption = str(r.caption);
    out.push({ url, text: caption, name: u, profile: u ? `https://www.instagram.com/${u}/` : '', postedAt: iso(r.taken_at) });
    if (!url || !PH_CAPTION.test(caption) || !Array.isArray(r.comments)) continue;
    const base = url.endsWith('/') ? url : `${url}/`;
    const note = `On ${u ? `@${u}'s` : 'a'} post: "${caption.replace(/\s+/g, ' ').trim().slice(0, 90)}"`;
    for (const c of r.comments.filter(isObj)) {
      const co = isObj(c.owner) ? c.owner : {};
      const cu = str(co.username);
      const text = str(c.text).replace(/\s+/g, ' ').trim();
      const id = str(c.id);
      if (!cu || cu === u || !id || (text.length < MIN_COMMENT_CHARS && !BUYER_COMMENT.test(text))) continue;
      out.push({
        url: `${base}c/${id}/`, text, name: cu, profile: `https://www.instagram.com/${cu}/`,
        postedAt: iso(c.created_at), cityKnown: true, context: note,
      });
    }
  }
  return out.filter((p) => p.url && p.text);
}

function call(p: Platform, query: string, from: string, to: string) {
  const plain = query.replace(/"/g, '').replace(/\s+/g, ' ').trim();
  switch (p) {
    case 'reddit': return { provider: 'scrapecreators', capability: 'reddit/search-posts', options: { query, sort: 'relevance', timeframe: 'week', trim: true } };
    case 'instagram': return { provider: 'scrapecreators', capability: 'instagram/search-reels', options: { query: plain, date_posted: 'last-month' } };
    case 'tiktok': return { provider: 'scrapecreators', capability: 'tiktok/search-videos', options: { query: plain, date_posted: 'this-week', trim: true } };
    case 'facebook': return { provider: 'anyapi', capability: 'facebook/search-posts', options: { query, location: 'Port Harcourt, Nigeria', startDate: from, endDate: to, limit: 10 } };
  }
}

/** One search. Credits are read from the answer (fallback: the price seen in the live test) and counted as social credits. */
export async function searchPlatform(p: Platform, query: string, from: string, to: string) {
  const res = await post('/v2/scrape', { alexandria: call(p, query, from, to) });
  if (!res.ok) throw new Error(`Firecrawl ${p} ${res.status}`);
  const json: unknown = await res.json();
  const first = findList(json, 'alexandria')[0];
  if (isObj(first) && first.error) {
    // Feature 068: "found no public page for this input" = an empty search. Count what it cost (usually 0) and carry on.
    if (isEmptyAnswer(first.error)) {
      const cost = reportedCost(json) ?? 0;
      if (cost > 0) { try { await (await import('./budget')).recordCredits('social', cost); } catch (e) { console.error('credit count failed', e); } }
      return { posts: [] as OtherPost[], credits: cost };
    }
    throw new Error(`${p}: ${JSON.stringify(first.error).slice(0, 160)}`);
  }
  const credits = reportedCost(json) ?? PLATFORM_COST[p];
  try { await (await import('./budget')).recordCredits('social', credits); } catch (e) { console.error('credit count failed', e); }
  const posts = p === 'reddit' ? redditPosts(json) : p === 'facebook' ? facebookPosts(json) : p === 'tiktok' ? tiktokPosts(json) : instagramPosts(json);
  return { posts, credits };
}
