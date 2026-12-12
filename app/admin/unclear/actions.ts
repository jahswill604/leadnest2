'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logEvent } from '@/lib/engine/events';

/** Feature 057: the owner lists a doubtful post. It then shows in the user feed. */
export async function approveUnclearAction(id: string): Promise<void> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/.test(id)) return;
  const { error } = await createAdminSupabase().from('leads').update({ intent_status: 'clear', intent_reason: null, owner_approved: true }).eq('id', id);
  if (error) {
    console.error('approve unclear failed', error.message);
    return;
  }
  await logEvent('owner_action', 'Owner listed one unclear-intent post.');
  revalidatePath('/dashboard', 'layout');
  revalidatePath('/admin', 'layout');
}
