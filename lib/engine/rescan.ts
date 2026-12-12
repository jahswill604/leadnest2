// Feature 059: scan listed leads in small batches. A lead is scanned once (intent_checked_at). Leads the owner approved are never moved.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logEvent } from './events';
import { reviewBatch, type ReviewIn } from './ai-review';

const PER_CALL = 8;
const CALLS = 2;

export type ScanResult = { checked: number; flagged: number; left: number; wait: number; error?: string };

function pending() {
  return createAdminSupabase()
    .from('leads')
    .select('id, post_text, niche, city', { count: 'exact' })
    .eq('intent_status', 'clear')
    .is('intent_checked_at', null)
    .or('owner_approved.is.null,owner_approved.eq.false');
}

export async function scanListed(): Promise<ScanResult> {
  const db = createAdminSupabase();
  const { data, count, error } = await pending().order('posted_at', { ascending: false }).limit(PER_CALL * CALLS);
  if (error) return { checked: 0, flagged: 0, left: 0, wait: 0, error: error.message };
  const rows = (data ?? []) as { id: string; post_text: string; niche: string; city: string | null }[];
  let checked = 0;
  let flagged = 0;
  let wait = 0;
  let err: string | undefined;
  for (let i = 0; i < rows.length; i += PER_CALL) {
    const batch: ReviewIn[] = rows.slice(i, i + PER_CALL).map((r) => ({ id: r.id, text: r.post_text, niche: r.niche, city: r.city }));
    const out = await reviewBatch(batch);
    if (!out.ok) {
      if (out.status === 0) err = 'GROQ_API_KEY is not set in Vercel.';
      else if (out.status === 429) wait = Math.min(out.retryAfter, 60);
      else err = `Groq did not answer (${out.status}).`;
      break;
    }
    const now = new Date().toISOString();
    for (const it of out.items) {
      const patch = it.flag ? { intent_status: 'unclear', intent_reason: it.flag, intent_checked_at: now } : { intent_checked_at: now };
      const { error: e } = await db.from('leads').update(patch).eq('id', it.id).eq('intent_status', 'clear');
      if (e) { err = e.message; continue; }
      checked++;
      if (it.flag) flagged++;
    }
  }
  if (flagged > 0) await logEvent('info', `AI scan moved ${flagged} listed posts to Unclear intent.`);
  const left = Math.max(0, (count ?? 0) - checked);
  return { checked, flagged, left, wait, error: err };
}

export async function countUnscanned(): Promise<number> {
  const { count } = await pending().limit(1);
  return count ?? 0;
}
