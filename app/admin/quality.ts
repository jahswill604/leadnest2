import { createAdminSupabase } from '@/lib/supabase/admin';
import { judgeIntent } from '@/lib/engine/intent';

// Feature 047: finds stored social leads that fail the clear-intent check. Market Square pages are structured requests and are not judged here.
export type LowIntent = { id: string; reason: string; text: string; poster: string | null };

export async function findLowIntent(): Promise<LowIntent[]> {
  const { data, error } = await createAdminSupabase()
    .from('leads')
    .select('id, post_text, poster, source')
    .not('source', 'ilike', 'marketsquare%')
    .limit(2000);
  if (error) throw new Error(error.message);
  const out: LowIntent[] = [];
  for (const r of (data ?? []) as { id: string; post_text: string; poster: string | null }[]) {
    const j = judgeIntent(r.post_text);
    if (!j.ok) out.push({ id: r.id, reason: j.reason, text: r.post_text, poster: r.poster });
  }
  return out;
}
