'use server';

import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { searchXPosts } from '@/lib/engine/firecrawl';
import { creditsLeft } from '@/lib/engine/budget';
import { xWindow } from '@/lib/engine/x-window';
import { parseXPost } from '@/lib/engine/social';
import { buildLead } from '@/lib/engine/lead';
import { screenLead } from '@/lib/engine/check-intent';
import { heldFromXPost } from '@/lib/engine/held';
import { namedCities, PORT_HARCOURT } from '@/lib/engine/cities';

// Feature 081a. One X search per call, judged by the same rules as a normal research.
const queryFor = (ask: string) => `"${ask.replace(/"/g, '').trim().slice(0, 40)}" "Port Harcourt"`;

export type Row = { url: string; text: string; verdict: string; why: string };
export type TestResult = { ok: boolean; message: string; rows: Row[] };

export async function testNicheAction(ask: string): Promise<TestResult> {
  await requireAdmin();
  const rows: Row[] = [];
  try {
    if ((await creditsLeft('social')) <= 0) return { ok: false, message: "Today's credits for social searches are used up.", rows };
    const db = createAdminSupabase();
    const now = new Date();
    const { from, to } = xWindow(0, now);
    const r = await searchXPosts(queryFor(ask), from, to);
    const urls = r.posts.map((p) => p.url);
    const [a, b] = await Promise.all([
      db.from('leads').select('source_url').in('source_url', urls),
      db.from('rejected_items').select('url').in('url', urls),
    ]);
    const seen = new Set([...(a.data ?? []).map((x) => x.source_url as string), ...(b.data ?? []).map((x) => x.url as string)]);
    for (const post of r.posts) {
      const row = { url: post.url, text: post.text.slice(0, 300) };
      if (seen.has(post.url)) { rows.push({ ...row, verdict: 'Seen before', why: '' }); continue; }
      seen.add(post.url);
      const parsed = parseXPost(post, now, { anyCity: true });
      const lead = await screenLead(parsed.ok ? buildLead(parsed.lead, now) : null, { chooseCity: true });
      const why = parsed.ok ? 'too weak or too old' : parsed.reason;
      const held = lead ? null : heldFromXPost(post, now, why);
      const c = namedCities(post.text)[0] ?? PORT_HARCOURT;
      const keep = lead ?? (held ? { ...held, city: c, area: c } : null);
      if (keep) {
        const { error } = await db.from('leads').upsert(keep, { onConflict: 'source_url', ignoreDuplicates: true });
        if (error) throw new Error(error.message);
        const clear = keep.intent_status === 'clear';
        rows.push({ ...row, verdict: clear ? `Real lead (${keep.city})` : 'Unclear', why: String(keep.intent_reason ?? '') });
      } else {
        await db.from('rejected_items').insert({ url: post.url, reason: why, post_text: post.text.slice(0, 1000), poster: post.username });
        rows.push({ ...row, verdict: 'Rejected', why });
      }
    }
    return { ok: true, message: `${r.posts.length} posts found, ${r.credits} credits used.`, rows };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'The search failed.', rows };
  }
}

export async function saveNicheAction(ask: string, niche: string): Promise<string> {
  await requireAdmin();
  const { error } = await createAdminSupabase().from('sources').upsert(
    { url: `x:query:${queryFor(ask)}`, platform: 'x', kind: 'query', status: 'winner', niche, origin: 'niche-test' },
    { onConflict: 'url' },
  );
  return error ? `Not saved: ${error.message}` : 'Saved. Normal research will use it.';
}
