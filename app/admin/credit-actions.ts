'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { logEvent } from '@/lib/engine/events';
import { logActivity } from '@/lib/engine/activity';
import { addBonus, setCarry } from '@/lib/engine/budget';
import { startResearchAction } from './actions';

// Feature 055. Owner only. Adds extra credits for today and carries on with the research.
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

export async function carryBonusAction(on: boolean): Promise<CreditResult> {
  await requireAdmin();
  try {
    await setCarry(on);
    await logEvent('owner_action', on ? 'Owner: unused extra credits move to tomorrow.' : 'Owner: unused extra credits do NOT move to tomorrow.');
    revalidatePath('/admin', 'layout');
    return { ok: true, message: on ? 'Unused extra credits will be added to tomorrow.' : 'Unused extra credits will not be added to tomorrow.' };
  } catch (e) {
    console.error('carry switch failed', e instanceof Error ? e.message : e);
    return { ok: false, message: 'Could not save that. Try again.' };
  }
}
