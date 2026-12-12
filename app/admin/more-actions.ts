'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logEvent } from '@/lib/engine/events';
import { findLowIntent } from './quality';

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

/** Removes one stored lead. Cannot be undone. The engine could save it again if the same page is read again. */
export async function deleteLeadAction(id: string) {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) return;
  const { error } = await createAdminSupabase().from('leads').delete().eq('id', id);
  if (error) {
    console.error('delete lead failed', error.message);
    return;
  }
  await logEvent('owner_action', 'Owner deleted one lead.');
  revalidatePath('/admin', 'layout');
}

/** Feature 047: removes the stored social leads that fail the clear-intent check. Recomputed on the server, never taken from the page. */
export async function removeLowIntentAction() {
  await requireAdmin();
  const bad = await findLowIntent();
  const db = createAdminSupabase();
  let removed = 0;
  for (let i = 0; i < bad.length; i += 100) {
    const ids = bad.slice(i, i + 100).map((b) => b.id);
    const { error } = await db.from('leads').delete().in('id', ids);
    if (error) {
      console.error('remove low intent failed', error.message);
      break;
    }
    removed += ids.length;
  }
  await logEvent('owner_action', `Owner removed ${removed} low-intent lead(s) with the quality check.`);
  revalidatePath('/admin', 'layout');
}
