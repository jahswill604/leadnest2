'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { setPaused, stopAll, stopJob } from '@/lib/engine/control';
import { logEvent, resolveEvent } from '@/lib/engine/events';
import { logActivity, recentActivity, progress } from '@/lib/engine/activity';
import { beginResearch, endResearch, researchState, setAutoMode } from '@/lib/engine/research';

// Every action checks the owner again. Nothing here deletes leads or history.
async function done(message: string) {
  await logEvent('owner_action', message);
  revalidatePath('/admin', 'layout');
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

// ---- Live view (feature 039): the page asks for this every few seconds ----
export async function activityAction() {
  await requireAdmin();
  const [lines, p] = await Promise.all([recentActivity(80), progress()]);
  return { lines, p, now: new Date().toISOString() };
}

// ---- Research (features 036 and 037) ----

/**
 * Starts a research if none is open. Feature 075: it no longer calls the app's own address (that gave 508 errors).
 * The Supabase minute timer sees the open research and runs the first step within a minute, then one step a minute,
 * so the phone can lock. Also used by 'Continue research' (the timer carries on a research that stopped moving).
 */
export async function startResearchAction() {
  await requireAdmin();
  const s = await researchState();
  if (!s.research_active) {
    await beginResearch();
    await logEvent('owner_action', 'Owner started a research.');
    await logActivity('research', 'Research started by you.');
  } else {
    await logActivity('research', 'Continue pressed: the minute timer carries on the open research.');
  }
  await logActivity('research', 'The next step is picked up by the minute timer within about a minute.');
  revalidatePath('/admin');
  return { ok: true };
}

export async function stopResearchAction() {
  await requireAdmin();
  await endResearch('Ended by owner.');
  await logActivity('research', 'Research ended by you.');
  await done('Owner ended the open research.');
}

export async function setAutoAction(on: boolean) {
  await requireAdmin();
  await setAutoMode(on);
  await done(on ? 'Owner switched research to Automatic (one research every 24 hours).' : 'Owner switched research to Manual.');
}
