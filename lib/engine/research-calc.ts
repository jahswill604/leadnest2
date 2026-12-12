// Pure rules for the research run (features 036 and 037). No database, no network.
export const RUN_EVERY_MS = 24 * 3_600_000; // Automatic mode starts one research every 24 hours
export const STALE_RUN_MS = 20 * 3_600_000; // an open research older than this is closed as timed out
export const MAX_STEPS = 1000; // safety stop for one research (6000 X searches at 8 per step is about 750 steps)
export const STALL_MS = 150_000; // feature 053: an open research that has not moved for this long, with no step running, is stalled

export type ResearchRow = { auto_mode: boolean; research_active: boolean; research_started_at: string | null };
export type QueueResult = { ran?: boolean; why?: string; results?: unknown[] };
export type StallRow = { research_active: boolean; updated_at: string | null; research_lease_until: string | null };

const ageMs = (iso: string | null, now: Date) => (iso ? now.getTime() - Date.parse(iso) : NaN);

export function runIsStale(row: ResearchRow, now: Date): boolean {
  return row.research_active && ageMs(row.research_started_at, now) >= STALE_RUN_MS;
}

/**
 * Feature 053: the page said RUNNING while nothing ran. A step cut off by the 60 second limit never hands the chain on.
 * Stalled = research open, engine not paused, no step holds the lease, and the last step finished more than STALL_MS ago.
 */
export function isStalled(row: StallRow, paused: boolean, now: Date): boolean {
  if (!row.research_active || paused) return false;
  const lease = row.research_lease_until ? Date.parse(row.research_lease_until) : 0;
  if (lease > now.getTime()) return false; // a step is running right now
  const last = row.updated_at ? Date.parse(row.updated_at) : NaN;
  return Number.isFinite(last) && now.getTime() - last > STALL_MS;
}

/**
 * What a ping from the schedule should do. An open research (started by the button or by Automatic) is always carried on,
 * so a research survives a broken chain. A NEW research starts by itself only in Automatic mode.
 */
export function autoDecision(row: ResearchRow, now: Date): { do: 'manual' | 'step' | 'start' | 'wait'; nextAt?: string } {
  const age = ageMs(row.research_started_at, now);
  if (row.research_active && Number.isFinite(age) && age < STALE_RUN_MS) return { do: 'step' };
  if (!row.auto_mode) return { do: 'manual' };
  if (!Number.isFinite(age) || age >= RUN_EVERY_MS) return { do: 'start' };
  return { do: 'wait', nextAt: new Date(Date.parse(row.research_started_at as string) + RUN_EVERY_MS).toISOString() };
}

const num = (v: unknown) => (typeof v === 'number' ? v : 0);

/**
 * Reads one queue step and says whether the research is finished, why, and how many credits the step used.
 * Feature 039: "work done" counts searches run and pages read or skipped, not only credits, because X searches can report 0 credits.
 */
export function judgeStep(r: QueueResult, step: number): { finished: boolean; note: string | null; credits: number } {
  if (r.ran === false) {
    const why = r.why ?? '';
    const note = why === 'paused' ? 'The engine is paused. Resume it, then run research again.' : why.includes('budget') ? "Today's credits are used up." : `Stopped: ${why || 'nothing to run'}`;
    return { finished: true, note, credits: 0 };
  }
  const results = (Array.isArray(r.results) ? r.results : []) as Record<string, unknown>[];
  let credits = 0;
  let work = 0;
  const errors: string[] = [];
  for (const x of results) {
    credits += num(x?.credits);
    work += num(x?.credits) + num(x?.queries) + num(x?.checked) + num(x?.rejected) + num(x?.saved);
    if (typeof x?.error === 'string') errors.push(x.error);
  }
  if (results.length === 0) return { finished: true, note: 'No job was free to run. Try again in a few minutes.', credits };
  if (errors.length === results.length) return { finished: true, note: `Stopped: ${errors[0]}`, credits };
  if (work === 0) return { finished: true, note: 'Nothing new to search right now.', credits };
  if (step >= MAX_STEPS) return { finished: true, note: 'Step limit reached for this research.', credits };
  return { finished: false, note: null, credits };
}
