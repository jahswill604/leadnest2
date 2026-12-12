'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { setPaused, stopAll, stopJob } from '@/lib/engine/control';
import { logEvent, resolveEvent } from '@/lib/engine/events';
import { beginResearch, endResearch, researchState, researchStep, setAutoMode } from '@/lib/engine/research';

// Every action checks the owner again. Nothing here deletes leads or history.
async function done(message: string) {
  await logEvent('owner_action', message);
  revalidatePath('/admin');
}

export async function pauseAction() {
  await requireAdmin();
  await setPaused(true, 'Paused by owner.');
  await done('Owner paused the engine.');
}

export async function resumeAction() {
  await requireAdmin();
  await setPaused(false, null);
  await done('Owner resumed the engine.');
}

export async function stopAllAction() {
  await requireAdmin();
  await stopAll('Stopped by owner. Press Resume to start again.');
  await done('Owner stopped everything.');
}

export async function stopJobAction(jobId: string) {
  await requireAdmin();
  await stopJob(jobId);
  await done('Owner stopped one job.');
}

export async function dismissAction(eventId: string) {
  await requireAdmin();
  await resolveEvent(eventId);
  revalidatePath('/admin');
}

// ---- Research (feature 036) ----

/** Starts a research if none is open. The panel then calls stepResearchAction until it says finished. */
export async function startResearchAction() {
  await requireAdmin();
  const s = await researchState();
  if (!s.research_active) {
    await beginResearch();
    await logEvent('owner_action', 'Owner started a research.');
  }
  return { ok: true };
}

/** One step of the open research (one Market Square slice and one X slice, inside today's credits). */
export async function stepResearchAction() {
  await requireAdmin();
  return researchStep();
}

export async function stopResearchAction() {
  await requireAdmin();
  await endResearch('Ended by owner.');
  await done('Owner ended the open research.');
}

export async function setAutoAction(on: boolean) {
  await requireAdmin();
  await setAutoMode(on);
  await done(on ? 'Owner switched research to Automatic (one research every 24 hours).' : 'Owner switched research to Manual.');
}
