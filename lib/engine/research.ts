import { createAdminSupabase } from '@/lib/supabase/admin';
import { runQueue } from './queue';
import { autoDecision, judgeStep, runIsStale, type QueueResult, type ResearchRow, type StallRow } from './research-calc';

// Features 036 and 037. One research = several queue steps spread over the day's credit allowance (feature 034).
// The steps run on the SERVER, one per call of the route. The phone is not needed.
// Feature 075: the next step is asked for by the Supabase minute timer (`engine_tick`), not by the app calling itself.
// Manual (default): only the admin button starts a research. Automatic: the schedule ping starts one every 24 hours.
// The 30 minute GitHub heartbeat is the safety net: it carries on any open research the minute timer missed.
// Feature 053: updated_at and the lease are read too, so the page can tell a research that is really running from one that stalled.
export type ResearchState = ResearchRow & StallRow & {
  research_finished_at: string | null;
  research_steps: number;
  research_credits: number;
  research_note: string | null;
};
export type StepResult = { ran: true; state: 'running' | 'finished' | 'idle'; note: string | null; steps: number; credits: number };
export type TickResult = { ran: false; why: string } | { ran: true; action: 'start' | 'step' };

const LEASE_MS = 90_000; // one step may run at a time; a step is cut off at 60 seconds, so 90 seconds is safe
const db = () => createAdminSupabase();
const iso = () => new Date().toISOString();
const COLS = 'auto_mode, research_active, research_started_at, research_finished_at, research_steps, research_credits, research_note, updated_at, research_lease_until';
const EMPTY: ResearchState = {
  auto_mode: false,
  research_active: false,
  research_started_at: null,
  research_finished_at: null,
  research_steps: 0,
  research_credits: 0,
  research_note: null,
  updated_at: null,
  research_lease_until: null,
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

/** Takes the one-step-at-a-time lease. False means another step is running now. */
export async function takeLease(): Promise<boolean> {
  const { data, error } = await db()
    .from('engine_control')
    .update({ research_lease_until: new Date(Date.now() + LEASE_MS).toISOString() })
    .eq('id', 1)
    .or(`research_lease_until.is.null,research_lease_until.lt.${iso()}`)
    .select('id');
  if (error) {
    console.error('research lease failed', error.message);
    return false;
  }
  return (data?.length ?? 0) > 0;
}

export async function dropLease() {
  await db().from('engine_control').update({ research_lease_until: null }).eq('id', 1);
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

/**
 * Feature 075: runs ONE step under the lease and stops. It no longer calls the app's own address for the next step
 * (Vercel answered those self-calls with 508, loop detected). The next step is asked for from OUTSIDE the app:
 * the Supabase minute timer (`engine_tick`, only while a research is open and not paused), with the GitHub heartbeat as backup.
 */
export async function runOneStep(): Promise<void> {
  if (!(await takeLease())) return;
  try {
    await researchStep();
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'unknown error';
    console.error('research step failed', msg);
    await db().from('engine_control').update({ research_note: `A step failed: ${msg}. The minute timer tries again.`, updated_at: iso() }).eq('id', 1);
  } finally {
    await dropLease();
  }
}

/** What the schedule ping decides. It starts a research (Automatic only) but does not run the step: the route does that. */
export async function autoTick(now = new Date()): Promise<TickResult> {
  const row = await researchState();
  if (runIsStale(row, now)) {
    await endResearch('Timed out after 20 hours.');
    row.research_active = false;
  }
  const d = autoDecision(row, now);
  if (d.do === 'manual') return { ran: false, why: 'manual mode: no open research, nothing started' };
  if (d.do === 'wait') return { ran: false, why: `next research at ${d.nextAt}` };
  const action: 'start' | 'step' = d.do === 'start' ? 'start' : 'step';
  if (action === 'start') await beginResearch();
  return { ran: true, action };
}
