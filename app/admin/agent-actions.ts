'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { isPaused, setPaused } from '@/lib/engine/control';
import { logEvent } from '@/lib/engine/events';
import { beginResearch, researchState } from '@/lib/engine/research';
import { runAgentOnce } from '@/lib/engine/agent-switch';
import { chooseCap } from '@/lib/engine/agent-run-calc';

// Feature 084d2. The Firecrawl agent card on the main engine page: start one agent run (cap 100, 200 or 300) or look at it now.
/** Starts one run. Opens a research too, so the minute timer watches the job and saves its leads. */
export async function startAgentRunAction(cap: number): Promise<string> {
  await requireAdmin();
  if (await isPaused()) await setPaused(false, null);
  const s = await researchState();
  if (!s.research_active) await beginResearch();
  const c = chooseCap(cap);
  await logEvent('owner_action', `Owner started a Firecrawl agent run (up to ${c} credits).`);
  const r = await runAgentOnce({ manual: true, cap: c });
  revalidatePath('/admin');
  return r.why;
}

/** One look at the open run, now (reading is free). If the job has ended, its leads are saved a few at a time. */
export async function checkAgentRunAction(): Promise<string> {
  await requireAdmin();
  const r = await runAgentOnce({ manual: true, start: false });
  revalidatePath('/admin');
  return r.why;
}
