'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { setPaused, stopAll, stopJob } from '@/lib/engine/control';
import { logEvent, resolveEvent } from '@/lib/engine/events';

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
