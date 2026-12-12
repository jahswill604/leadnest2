import { revalidatePath } from 'next/cache';
import { createAdminSupabase } from '@/lib/supabase/admin';

// Feature 049: the ONE way the owner removes leads (single Delete button and the quality check).
// Why: before, a delete only removed the row. The engine could read the same post again and save it again,
// so deleted leads came back. Now the post's link goes on the `deleted_leads` list first; the database
// trigger `leads_skip_deleted` then refuses to store that link again, whatever code tries to save it.
// Order matters: remember first, delete second. If remembering fails, nothing is deleted.
export type RemoveResult = { removed: number; error?: string };

export async function removeLeads(ids: string[], reason: string): Promise<RemoveResult> {
  const db = createAdminSupabase();
  let removed = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const { data: rows, error: readError } = await db.from('leads').select('id, source_url, post_text').in('id', chunk);
    if (readError) return { removed, error: readError.message };
    if (!rows || rows.length === 0) continue;
    const { error: blockError } = await db.from('deleted_leads').upsert(
      rows.map((r) => ({ source_url: r.source_url as string, reason, post_text: String(r.post_text ?? '').slice(0, 300) })),
      { onConflict: 'source_url', ignoreDuplicates: true },
    );
    if (blockError) return { removed, error: blockError.message };
    const { data: gone, error: deleteError } = await db.from('leads').delete().in('id', rows.map((r) => r.id as string)).select('id');
    if (deleteError) return { removed, error: deleteError.message };
    removed += gone?.length ?? 0;
  }
  // The owner pages and the user feed must both show the change straight away.
  revalidatePath('/dashboard', 'layout');
  revalidatePath('/admin', 'layout');
  return { removed };
}
