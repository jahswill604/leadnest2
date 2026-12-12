'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logEvent } from '@/lib/engine/events';
import { findLowIntent } from './quality';
import { removeLeads, type RemoveResult } from './remove-leads';

// Feature 046. Every action checks the owner again.

/** Forget that a key was used up, so the engine tries it again. A refused call costs no credits. */
export async function clearKeySpentAction(fp: string) {
  await requireAdmin();
  if (!/^[0-9a-f]{10}$/.test(fp)) return;
  const { error } = await createAdminSupabase().from('firecrawl_keys').update({ exhausted_at: null, updated_at: new Date().toISOString() }).eq('fp', fp);
  if (error) {
    console.error('clear key failed', error.message);
    return;
  }
  await logEvent('owner_action', `Owner marked key ${fp} ready again.`);
  revalidatePath('/admin', 'layout');
}

/** Removes one stored lead for good (feature 049: its link is also blocked, so the engine cannot save it again). */
export async function deleteLeadAction(id: string): Promise<RemoveResult> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) return { removed: 0, error: 'Bad lead id.' };
  const r = await removeLeads([id], 'owner deleted');
  if (r.error) console.error('delete lead failed', r.error);
  else await logEvent('owner_action', `Owner deleted ${r.removed} lead (blocked from coming back).`);
  return r;
}

/** Feature 050: the owner keeps a lead the quality check flagged. It stays in the feed and is never flagged again. */
export async function approveLeadAction(id: string): Promise<void> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) return;
  const { error } = await createAdminSupabase().from('leads').update({ owner_approved: true }).eq('id', id);
  if (error) {
    console.error('approve lead failed', error.message);
    return;
  }
  await logEvent('owner_action', 'Owner approved one flagged lead.');
  revalidatePath('/dashboard', 'layout');
  revalidatePath('/admin', 'layout');
}

/** Feature 047: removes the stored social leads that fail the clear-intent check. Recomputed on the server, never taken from the page. */
export async function removeLowIntentAction() {
  await requireAdmin();
  const bad = await findLowIntent();
  const r = await removeLeads(bad.map((b) => b.id), 'owner removed: failed the clear-intent check');
  if (r.error) console.error('remove low intent failed', r.error);
  await logEvent('owner_action', `Owner removed ${r.removed} low-intent lead(s) with the quality check (blocked from coming back).`);
}
