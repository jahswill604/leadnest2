import { createAdminSupabase } from '@/lib/supabase/admin';
import { runQueue } from './queue';
import { autoDecision, judgeStep, runIsStale, type QueueResult, type ResearchRow } from './research-calc';

// Feature 036. One research = several queue steps spread over the day's credit allowance (feature 034).
// Manual (default): only the admin button starts and drives it. Automatic: the schedule ping starts one every 24 hours.
export type ResearchState = ResearchRow & {
  research_finished_at: string | null;
  research_steps: number;
  research_credits: number;
  research_note: string | null;
};
export type StepResult = { ran: true; state: 'running' | 'finished' | 'idle'; note: string | null; steps: number; credits: number };

const db = () => createAdminSupabase();
const iso = () => new Date().toISOString();
const COLS = 'auto_mode, research_active, research_started_at, research_finished_at, research_steps, research_credits, research_note';
const EMPTY: ResearchState = {
  auto_mode: false,
  research_active: false,
  research_started_at: null,
  research_finished_at: null,
  research_steps: 0,
  research_credits: 0,
  research_note: null,
};

export async function researchState(): Promise<ResearchState> {
  const { data } = await db().from('engine_control').select(COLS).eq('id', 1).single();
  return { ...EMPTY, ...(data ?? {}) } as ResearchState;
}

export async function setAutoMode(on: boolean) {
  await db().from('engine_control').update({ auto_mode: on, updated_at: iso() }).eq('id', 1);
}

export async function beginResearch() {
  await db()
    .from('engine_control')
    .update({ research_active: true, research_started_at: iso(), research_finished_at: null, research_steps: 0, research_credits: 0, research_note: null, updated_at: iso() })
    .eq('id', 1);
}

export async function endResearch(note: string | null) {
  await db().from('engine_control').update({ research_active: false, research_finished_at: iso(), research_note: note, updated_at: iso() }).eq('id', 1);
}

/** One step of an open research: one queue round (one Market Square slice and one X slice, inside today's credits). */
export async function researchStep(): Promise<StepResult> {
  const row = await researchState();
  if (!row.research_active) {
    return { ran: true, state: 'idle', note: row.research_note, steps: row.research_steps, credits: row.research_credits };
  }
  const result = (await runQueue()) as QueueResult;
  const steps = row.research_steps + 1;
  const j = judgeStep(result, steps);
  const credits = row.research_credits + j.credits;
  await db().from('engine_control').update({ research_steps: steps, research_credits: credits, updated_at: iso() }).eq('id', 1);
  if (j.finished) await endResearch(j.note);
  return { ran: true, state: j.finished ? 'finished' : 'running', note: j.note, steps, credits };
}

/** What the schedule ping does. In Manual mode, nothing at all. */
export async function autoTick(now = new Date()): Promise<StepResult | { ran: false; why: string }> {
  const row = await researchState();
  if (runIsStale(row, now)) {
    await endResearch('Timed out after 20 hours.');
    row.research_active = false;
  }
  const d = autoDecision(row, now);
  if (d.do === 'manual') return { ran: false, why: 'manual mode: nothing started' };
  if (d.do === 'wait') return { ran: false, why: `next research at ${d.nextAt}` };
  if (d.do === 'start') await beginResearch();
  return researchStep();
}
