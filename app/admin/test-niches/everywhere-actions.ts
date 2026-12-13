'use server';

import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { post, reportedCost, findWebHits, searchXPosts, type XPost } from '@/lib/engine/firecrawl';
import { creditsLeft, recordCredits } from '@/lib/engine/budget';
import { parseXPost } from '@/lib/engine/social';
import { buildLead } from '@/lib/engine/lead';
import { screenLead } from '@/lib/engine/check-intent';
import { pageDate } from '@/lib/engine/page-date';

// Features 081d and 081e. Test page only: nothing is saved, and the main research keeps its own age rule.
const SITES: Record<string, string> = {
  TikTok: 'site:tiktok.com', Instagram: 'site:instagram.com', Reddit: 'site:reddit.com', Facebook: 'site:facebook.com',
  'Forums and Q&A': '(site:nairaland.com OR site:quora.com)', 'Other websites': '',
};
const WEEK = 7 * 86_400_000;
const MAX_OPEN = 8; // pages opened per source to find a date (one search returns at most 8)

export type Found = { url: string; text: string; verdict: string };
export type SourceResult = { ok: boolean; message: string; rows: Found[] };

const norm = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;

// TikTok video ids and Instagram post codes carry the time they were made.
function dateFromUrl(url: string): number | null {
  const tt = url.match(/tiktok\.com\/.*\/video\/(\d{15,})/);
  if (tt) return Number(BigInt(tt[1]) / BigInt(4294967296)) * 1000;
  const ig = url.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|tv)\/([A-Za-z0-9_-]{10,})/);
  if (!ig) return null;
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let id = BigInt(0);
  for (const c of ig[1].slice(0, 11)) id = id * BigInt(64) + BigInt(abc.indexOf(c));
  return Number(id / BigInt(8388608)) + 1314220021721;
}

// Opens the page (1 credit) and reads its date from the page details, then from the first lines of its text.
async function dateFromPage(url: string, now: number): Promise<{ at: number; how: 'details' | 'text' } | null> {
  try {
    const res = await post('/v2/scrape', { url, formats: ['markdown'], onlyMainContent: false });
    if (!res.ok) return null;
    await recordCredits('social', 1);
    const json = (await res.json()) as { data?: { markdown?: string; metadata?: Record<string, unknown> } };
    return pageDate(json.data?.metadata ?? {}, json.data?.markdown ?? '', now);
  } catch {
    return null;
  }
}

export async function searchSourceAction(source: string, ask: string): Promise<SourceResult> {
  await requireAdmin();
  const rows: Found[] = [];
  try {
    if ((await creditsLeft('social')) <= 0) return { ok: false, message: "Today's social search credits are used up.", rows };
    const now = new Date();
    const typed = ask.replace(/"/g, '').trim().slice(0, 40);
    const thing = typed.replace(/^(please\s+)?(i\s+)?(need|want|looking for|recommend|who knows|where can i (get|find))\s+((a|an|the)\s+)?/i, '') || typed;
    const a = /^[aeiou]/i.test(thing) ? 'an' : 'a';
    // The way customers talk, not sellers.
    const wants = [`i need ${a} ${thing}`, `looking for ${a} ${thing}`, `who knows ${a} ${thing}`];
    let posts: XPost[] = [];
    let musts = [...wants, `i need ${thing}`, `recommend ${a} ${thing}`];
    let credits = 0;
    if (source === 'X') {
      const day = (back: number) => new Date(now.getTime() - back * 86_400_000).toISOString().slice(0, 10);
      for (const q of [`"${wants[0]}" "Port Harcourt"`, `"${wants[1]}" "Port Harcourt"`, `"${thing}" "Port Harcourt"`, `${thing} Portharcourt`]) {
        const r = await searchXPosts(q, day(7), day(0));
        credits += r.credits;
        posts = r.posts;
        if (posts.length) break;
      }
      musts = [thing];
    } else {
      if (!(source in SITES)) return { ok: false, message: 'Unknown source.', rows };
      const query = `(${wants.map((w) => `"${w}"`).join(' OR ')}) "Port Harcourt" ${SITES[source]}`.trim();
      const res = await post('/v2/search', { query, limit: 8, sources: ['web'], tbs: 'qdr:w' });
      if (!res.ok) throw new Error(`Search failed (${res.status})`);
      const json: unknown = await res.json();
      credits = reportedCost(json) ?? 2;
      await recordCredits('social', credits);
      posts = findWebHits(json).map((h) => ({ id: h.url, url: h.url, username: 'web', text: `${h.title}. ${h.description}`, created_at: '' }));
    }
    const { data, error } = await createAdminSupabase().from('leads').select('source_url').in('source_url', posts.map((p) => p.url));
    if (error) throw new Error(error.message);
    const have = new Set((data ?? []).map((x) => x.source_url as string));
    let dup = 0, old = 0, hidden = 0, opened = 0, dated = 0, unknown = 0;
    for (const p of posts) {
      if (have.has(p.url)) { dup += 1; continue; }
      if (!musts.some((m) => norm(p.text).includes(norm(m)))) { hidden += 1; continue; }
      let at: number | null = p.created_at ? Date.parse(p.created_at) : dateFromUrl(p.url);
      let how = at ? (p.created_at ? 'post date' : 'link date') : '';
      if (at && now.getTime() - at > WEEK) { old += 1; continue; }
      // Age is checked here (7 days), so the request rules are run as if the post is new.
      const parsed = parseXPost({ ...p, created_at: now.toISOString() }, now, { anyCity: true });
      const lead = await screenLead(parsed.ok ? buildLead(parsed.lead, now) : null, { chooseCity: true });
      if (!lead) { hidden += 1; continue; }
      // No date yet: open the page and read the real date from it.
      if (!at && opened < MAX_OPEN) {
        opened += 1;
        credits += 1;
        const found = await dateFromPage(p.url, now.getTime());
        if (found) {
          dated += 1;
          at = found.at;
          how = 'page date';
          if (now.getTime() - at > WEEK) { old += 1; continue; }
        }
      }
      if (!at) unknown += 1;
      rows.push({
        url: p.url,
        verdict: `${lead.intent_status === 'clear' ? 'Looks like a request' : 'Unclear'} (${lead.city})`,
        text: `${at ? `${new Date(at).toISOString().slice(0, 10)} (${how})` : 'date unknown'}: ${p.text.slice(0, 250)}`,
      });
    }
    const pages = opened ? ` Opened ${opened} pages, found a date on ${dated}${unknown ? `; ${unknown} still unknown (page hidden or no date on it)` : ''}.` : '';
    return { ok: true, rows, message: `${posts.length} found, ${rows.length} to check. Left out: ${hidden} not requests, ${old} older than 7 days, ${dup} already saved.${pages} About ${credits} credits.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'The search failed.', rows };
  }
}
