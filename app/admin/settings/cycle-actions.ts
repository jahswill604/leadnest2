'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { cycleStep, setCycleEnabled, startCycle, type CycleStep } from '@/lib/engine/x-cycle';

/** Feature 060: starts the start-up batch (30 per niche). False when a cycle is already running. */
export async function startBatchAction(): Promise<boolean> {
  await requireAdmin();
  return startCycle(true);
}

/** One small step of the running cycle. The panel calls this again until it says finished. */
export async function cycleStepAction(): Promise<CycleStep> {
  await requireAdmin();
  try {
    const r = await cycleStep();
    if (r.state !== 'running') revalidatePath('/admin/settings');
    return r;
  } catch (e) {
    return { state: 'running', note: '', left: 0, added: 0, wait: 0, error: e instanceof Error ? e.message : 'The step failed.' };
  }
}

export async function setWeeklyAction(on: boolean): Promise<void> {
  await requireAdmin();
  await setCycleEnabled(on);
  revalidatePath('/admin/settings');
}
