'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/engine/activity';
import { logEvent } from '@/lib/engine/events';

// Feature 043: forget what was already checked, so it can be read again. Leads are never touched; saved pages are archived.
export async function resetReadingAction(scope: 'skipped' | 'all', word: string): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  if (word !== 'RESET' || (scope !== 'skipped' && scope !== 'all')) return { ok: false, message: 'Type RESET to confirm.' };
  const { data, error } = await createAdminSupabase().rpc('reset_reading', { scope });
  if (error) {
    console.error('reset failed', error.message);
    return { ok: false, message: error.message.includes('research_open') ? 'Research is still open. Tap End this research, wait 2 minutes, then try again.' : 'Reset failed. Nothing was changed.' };
  }
  const message = `Reset done: ${data} records cleared (${scope === 'all' ? 'read everything again' : 'skipped pages only'}).`;
  await logEvent('owner_action', message);
  await logActivity('research', message);
  revalidatePath('/admin');
  return { ok: true, message };
}
