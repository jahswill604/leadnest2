import { createAdminSupabase } from '@/lib/supabase/admin';
import { runQueue } from './queue';
import { autoDecision, judgeStep, runIsStale, type QueueResult, type ResearchRow, type StallRow } from './research-calc';

// Features 036 and 037. One research = several queue steps spread over the day's credit allowance (feature 034).
// The steps run on the SERVER as a chain: each step, when done, pings the route for the next one. The phone is not needed.
// Manual (default): only the admin button starts a research. Automatic: the schedule ping starts one every 24 hours.
// The 30 minute heartbeat is the safety net: it carries on any open research whose chain broke.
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
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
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

/** Asks the route to run the next step. The route answers 202 at once and works in the background, so this returns fast. Three tries (feature 053): one failed ping used to end the chain silently. */
export async function kickResearch(origin: string): Promise<boolean> {
  const secret = process.env.ENGINE_TRIGGER_SECRET || process.env.CRON_SECRET;
  if (!secret) return false;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch(`${origin}/api/engine/run?chain=1`, {
        headers: { Authorization: `Bearer ${secret}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      if (res.status === 202) return true;
      console.error('research kick answered', res.status);
    } catch (e) {
      console.error('research kick failed', e instanceof Error ? e.message : e);
    }
    if (attempt < 2) await wait(2000 * (attempt + 1));
  }
  return false;
}

/** Runs one step under the lease, then asks for the next one while the research is still open. */
export async function chainStep(origin: string): Promise<void> {
  if (!(await takeLease())) return;
  let again = false;
  try {
    const r = await researchStep();
    again = r.state === 'running';
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'unknown error';
    console.error('research step failed', msg);
    await db().from('engine_control').update({ research_note: `A step failed: ${msg}. The page restarts it, or the next heartbeat does.`, updated_at: iso() }).eq('id', 1);
  } finally {
    await dropLease();
  }
  if (again) await kickResearch(origin);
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
