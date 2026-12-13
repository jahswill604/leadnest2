'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logEvent } from '@/lib/engine/events';
import { whysOf } from '@/lib/engine/unclear-calc';
import { removeLeads } from '../remove-leads';

// Feature 073b: bulk actions for the Unclear list. Every action checks the owner again and only touches posts that are still unclear.
const ID = /^[0-9a-f-]{36}$/;
const MAX = 500;
const idsOf = (fd: FormData) => [...new Set(fd.getAll('ids').map(String).filter((i) => ID.test(i)))].slice(0, MAX);

/** List every selected post: it then shows in the user feed. */
export async function bulkListAction(fd: FormData): Promise<void> {
  await requireAdmin();
  const ids = idsOf(fd);
  if (!ids.length) return;
  const { data, error } = await createAdminSupabase()
    .from('leads').update({ intent_status: 'clear', intent_reason: null, owner_approved: true })
    .in('id', ids).eq('intent_status', 'unclear').select('id');
  if (error) { console.error('bulk list failed', error.message); return; }
  await logEvent('owner_action', `Owner listed ${data?.length ?? 0} unclear posts at once.`);
  revalidatePath('/dashboard', 'layout');
  revalidatePath('/admin', 'layout');
}

/** Delete every selected post for good (their links are blocked from coming back, as with the single Delete button). */
export async function bulkDeleteAction(fd: FormData): Promise<void> {
  await requireAdmin();
  const ids = idsOf(fd);
  if (!ids.length) return;
  const r = await removeLeads(ids, 'owner deleted');
  if (r.error) { console.error('bulk delete failed', r.error); return; }
  await logEvent('owner_action', `Owner deleted ${r.removed} unclear posts at once (blocked from coming back).`);
}

/** Delete every waiting post whose reason is a job post. The list is recomputed here on the server, never taken from the page. */
export async function deleteAllJobPostsAction(): Promise<{ removed: number; error?: string }> {
  await requireAdmin();
  const db = createAdminSupabase();
  const ids: string[] = [];
  for (let from = 0; from < 10_000; from += 1000) {
    const { data, error } = await db.from('leads').select('id, intent_reason').eq('intent_status', 'unclear').range(from, from + 999);
    if (error) return { removed: 0, error: error.message };
    for (const r of data ?? []) if (whysOf(r.intent_reason as string | null).includes('Job post')) ids.push(r.id as string);
    if (!data || data.length < 1000) break;
  }
  if (!ids.length) return { removed: 0 };
  const r = await removeLeads(ids, 'owner deleted: job post');
  if (r.error) console.error('delete job posts failed', r.error);
  else await logEvent('owner_action', `Owner deleted ${r.removed} unclear job posts at once (blocked from coming back).`);
  return r;
}
