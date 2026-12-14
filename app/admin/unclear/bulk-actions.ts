'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logEvent } from '@/lib/engine/events';
import { whysOf } from '@/lib/engine/unclear-calc';
import { isJunkAddress } from '@/lib/engine/catchall-calc';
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

// Feature 085c: "Move junk to rejected". Only by ADDRESS (isJunkAddress), never by the text. Nothing is deleted for good:
// the posts go to `rejected_items` (the engine skips them) and their full rows are kept in engine_kv `junk_undo`, so Undo puts them back.
const UNDO_KEY = 'junk_undo';
const UNDO_MAX = 500;

async function junkRows() {
  const db = createAdminSupabase();
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < 10_000; from += 1000) {
    const { data, error } = await db.from('leads').select('*').eq('intent_status', 'unclear').range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) if (isJunkAddress(String(r.source_url ?? ''))) rows.push(r);
    if (!data || data.length < 1000) break;
  }
  return rows.slice(0, UNDO_MAX);
}

export async function moveJunkAction(): Promise<{ moved: number; error?: string }> {
  await requireAdmin();
  const db = createAdminSupabase();
  try {
    const rows = await junkRows(); // recomputed here on the server, never taken from the page
    if (!rows.length) return { moved: 0 };
    const { error: keepError } = await db.from('engine_kv').upsert({ key: UNDO_KEY, value: { at: new Date().toISOString(), rows } }, { onConflict: 'key' });
    if (keepError) return { moved: 0, error: `Nothing moved: ${keepError.message}` }; // keep first, move second
    for (let i = 0; i < rows.length; i += 100) {
      const part = rows.slice(i, i + 100);
      const { error: rejError } = await db.from('rejected_items').insert(part.map((r) => ({ url: String(r.source_url), reason: 'owner moved: junk address', post_text: String(r.post_text ?? '').slice(0, 1000), poster: (r.poster as string | null) ?? null })));
      if (rejError) return { moved: 0, error: `Nothing moved: ${rejError.message}` };
      const { error: delError } = await db.from('leads').delete().in('id', part.map((r) => String(r.id)));
      if (delError) return { moved: i, error: delError.message };
    }
    await logEvent('owner_action', `Owner moved ${rows.length} junk-address posts to rejected (Undo kept).`);
    revalidatePath('/admin', 'layout');
    return { moved: rows.length };
  } catch (e) {
    return { moved: 0, error: e instanceof Error ? e.message : 'unknown error' };
  }
}

export async function undoJunkAction(): Promise<{ restored: number; error?: string }> {
  await requireAdmin();
  const db = createAdminSupabase();
  const { data } = await db.from('engine_kv').select('value').eq('key', UNDO_KEY).maybeSingle();
  const rows = ((data?.value as { rows?: Record<string, unknown>[] } | null)?.rows ?? []);
  if (!rows.length) return { restored: 0, error: 'Nothing to undo.' };
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100);
    const { error } = await db.from('leads').upsert(part, { onConflict: 'source_url', ignoreDuplicates: true });
    if (error) return { restored: i, error: error.message };
    await db.from('rejected_items').delete().in('url', part.map((r) => String(r.source_url))).eq('reason', 'owner moved: junk address');
  }
  await db.from('engine_kv').delete().eq('key', UNDO_KEY);
  await logEvent('owner_action', `Owner undid the junk move: ${rows.length} posts restored.`);
  revalidatePath('/admin', 'layout');
  return { restored: rows.length };
}

/** How many posts Undo would bring back. */
export async function undoCountAction(): Promise<number> {
  await requireAdmin();
  const { data } = await createAdminSupabase().from('engine_kv').select('value').eq('key', UNDO_KEY).maybeSingle();
  return ((data?.value as { rows?: unknown[] } | null)?.rows ?? []).length;
}
