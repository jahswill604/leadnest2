'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { logEvent } from '@/lib/engine/events';
import { logActivity } from '@/lib/engine/activity';
import { addBonus } from '@/lib/engine/budget';
import { startResearchAction } from './actions';

// Feature 055, changed in 080. Owner only. Adds extra credits for TODAY ONLY and carries on with the research.
// Unused extra credits are not moved to tomorrow.
const MAX_ADD = 100_000;
export type CreditResult = { ok: boolean; message: string };

export async function addCreditsAction(raw: number): Promise<CreditResult> {
  await requireAdmin();
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1 || n > MAX_ADD) return { ok: false, message: `Enter a whole number from 1 to ${MAX_ADD}.` };
  try {
    const extra = await addBonus(n);
    await logEvent('owner_action', `Owner added ${n} credits for today (extra today: ${extra}).`);
    await logActivity('research', `You added ${n} credits for today. Carrying on with the research.`);
    await startResearchAction();
    revalidatePath('/admin', 'layout');
    return { ok: true, message: `Added ${n} credits for today. The research is carrying on.` };
  } catch (e) {
    console.error('add credits failed', e instanceof Error ? e.message : e);
    return { ok: false, message: 'Could not add the credits. Try again.' };
  }
}
