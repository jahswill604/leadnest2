'use server';

import { requireAdmin } from '@/lib/admin';
import { post, reportedCost, findWebHits, searchXPosts, type XPost } from '@/lib/engine/firecrawl';
import { creditsLeft, recordCredits } from '@/lib/engine/budget';
import { parseXPost } from '@/lib/engine/social';
import { buildLead } from '@/lib/engine/lead';
import { screenLead } from '@/lib/engine/check-intent';

// Feature 081b. View only: nothing found here is saved as a lead.
const SITES: Record<string, string> = {
  TikTok: 'site:tiktok.com', Instagram: 'site:instagram.com', Reddit: 'site:reddit.com', Facebook: 'site:facebook.com',
  'Forums and Q&A': '(site:nairaland.com OR site:quora.com)', 'Other websites': '',
};

export type Found = { url: string; text: string; verdict: string };
export type SourceResult = { ok: boolean; message: string; rows: Found[] };

export async function searchSourceAction(source: string, ask: string): Promise<SourceResult> {
  await requireAdmin();
  const rows: Found[] = [];
  try {
    if ((await creditsLeft('social')) <= 0) return { ok: false, message: "Today's social search credits are used up.", rows };
    const now = new Date();
    const words = `${ask.replace(/"/g, '').trim().slice(0, 40)} Port Harcourt`;
    let posts: XPost[] = [];
    let credits = 0;
    let note = '';
    if (source === 'X') {
      const day = (back: number) => new Date(now.getTime() - back * 86_400_000).toISOString().slice(0, 10);
      const r = await searchXPosts(words, day(7), day(0));
      posts = r.posts;
      credits = r.credits;
      note = r.shape;
    } else {
      if (!(source in SITES)) return { ok: false, message: 'Unknown source.', rows };
      const res = await post('/v2/search', { query: `${words} ${SITES[source]}`.trim(), limit: 8, sources: ['web'], tbs: 'qdr:w' });
      if (!res.ok) throw new Error(`Search failed (${res.status})`);
      const json: unknown = await res.json();
      credits = reportedCost(json) ?? 2;
      await recordCredits('social', credits);
      // Web results carry no reliable date, so today is used only to run the request rules.
      posts = findWebHits(json).map((h) => ({ id: h.url, url: h.url, username: 'web', text: `${h.title}. ${h.description}`, created_at: now.toISOString() }));
    }
    for (const p of posts) {
      const parsed = parseXPost(p, now, { anyCity: true });
      const lead = await screenLead(parsed.ok ? buildLead(parsed.lead, now) : null, { chooseCity: true });
      const verdict = lead
        ? `${lead.intent_status === 'clear' ? 'Looks like a request' : 'Unclear'} (${lead.city})`
        : `Rejected: ${parsed.ok ? 'too weak or too old' : parsed.reason}`;
      const date = source === 'X' ? p.created_at : 'date unknown';
      rows.push({ url: p.url, text: `${date}: ${p.text.slice(0, 250)}`, verdict });
    }
    return { ok: true, message: `${posts.length} results, ${credits} credits.${note ? ` ${note}` : ''}`, rows };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'The search failed.', rows };
  }
}
