import { createAdminSupabase } from '@/lib/supabase/admin';
import { judgeIntent } from '@/lib/engine/intent';

// Feature 047: finds stored social leads that fail the clear-intent check. Market Square pages are structured requests and are not judged here.
// Feature 050: leads the owner approved (owner_approved = true) are skipped, and each item carries its link and poster so the owner can read the full post.
export type LowIntent = { id: string; reason: string; text: string; poster: string | null; url: string; source: string };

export async function findLowIntent(): Promise<LowIntent[]> {
  const { data, error } = await createAdminSupabase()
    .from('leads')
    .select('id, post_text, poster, source, source_url')
    .not('source', 'ilike', 'marketsquare%')
    .eq('owner_approved', false)
    .limit(2000);
  if (error) throw new Error(error.message);
  const out: LowIntent[] = [];
  for (const r of (data ?? []) as { id: string; post_text: string; poster: string | null; source: string; source_url: string }[]) {
    const j = judgeIntent(r.post_text);
    if (!j.ok) out.push({ id: r.id, reason: j.reason, text: r.post_text, poster: r.poster, url: r.source_url, source: r.source });
  }
  return out;
}
