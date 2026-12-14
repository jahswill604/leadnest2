// Feature 084d. Rules for the Firecrawl agent RUNNER that saves leads. Pure functions, no database, so they can be tested.
// One run = one agent job (cap 100, 200 or 300 credits, default 100). State lives in public.engine_kv under `agent_run`.
// A run: start the job, wait (reading a job costs nothing), when it ends save its results a few at a time (BATCH per step), then rest REST_HOURS.
// Every run gets a different slice of the short phrases (sliceOf), so a new run does not repeat the last one's wording.

export const AGENT_RUN_KEY = 'agent_run';
export const CAPS = [100, 200, 300] as const;
export const DEFAULT_CAP = 100;
export const MAX_JOB_MINUTES = 25; // a job still working after this long is given up on
export const REST_HOURS = 4; // Automatic starts a new run only this long after the last one ended
export const BATCH = 6; // results screened per step (each needs a page read; a step lives 60 seconds)
export const MAX_HANDLED = 600; // links remembered as handled
export const SLICE_SIZE = 10;

export interface AgentRun {
  phase: 'idle' | 'working';
  jobId: string | null;
  cap: number;
  round: number; // how many runs have started, used to pick the phrase slice
  startedAt: string | null;
  finishedAt: string | null;
  handled: string[]; // links of this and earlier runs already screened
  saved: number; // real requests saved by the current run
  unclear: number;
  credits: number; // credits the job used, counted once when it ends
  counted: boolean;
  note: string | null;
}

export const emptyRun = (): AgentRun => ({
  phase: 'idle', jobId: null, cap: DEFAULT_CAP, round: 0, startedAt: null, finishedAt: null, handled: [], saved: 0, unclear: 0, credits: 0, counted: false, note: null,
});

/** The cap the owner asked for, only 100, 200 or 300. Anything else becomes the default. */
export const chooseCap = (n: unknown): number => (CAPS as readonly number[]).includes(Number(n)) ? Number(n) : DEFAULT_CAP;

const isStr = (v: unknown): v is string => typeof v === 'string';
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Reads the saved value. Anything unreadable gives an empty idle run. */
export function parseAgentRun(v: unknown): AgentRun {
  if (typeof v !== 'object' || v === null) return emptyRun();
  const o = v as Record<string, unknown>;
  const e = emptyRun();
  return {
    phase: o.phase === 'working' ? 'working' : 'idle',
    jobId: isStr(o.jobId) && o.jobId ? o.jobId : null,
    cap: chooseCap(o.cap),
    round: Math.max(0, Math.floor(num(o.round))),
    startedAt: isStr(o.startedAt) ? o.startedAt : null,
    finishedAt: isStr(o.finishedAt) ? o.finishedAt : null,
    handled: Array.isArray(o.handled) ? o.handled.filter(isStr).slice(-MAX_HANDLED) : e.handled,
    saved: Math.max(0, num(o.saved)),
    unclear: Math.max(0, num(o.unclear)),
    credits: Math.max(0, num(o.credits)),
    counted: o.counted === true,
    note: isStr(o.note) ? o.note : null,
  };
}

/** Whether a new run may start. The owner's press always may (unless one is working); Automatic waits REST_HOURS after the last run ended. */
export function canStart(run: AgentRun, now: Date, manual: boolean): { ok: boolean; why: string } {
  if (run.phase === 'working') return { ok: false, why: 'An agent run is already working.' };
  if (manual || !run.finishedAt) return { ok: true, why: '' };
  const wait = Date.parse(run.finishedAt) + REST_HOURS * 3_600_000 - now.getTime();
  if (wait > 0) return { ok: false, why: `The agent rests ${Math.ceil(wait / 60_000)} more minutes.` };
  return { ok: true, why: '' };
}

/** The state after a job has been started. The handled links are kept, so a new run never screens the same link twice. */
export function startRun(prev: AgentRun, jobId: string, cap: number, now: Date): AgentRun {
  return { ...prev, phase: 'working', jobId, cap, round: prev.round + 1, startedAt: now.toISOString(), finishedAt: null, saved: 0, unclear: 0, credits: 0, counted: false, note: null };
}

/** True when the job has been working longer than MAX_JOB_MINUTES. */
export const tooLong = (run: AgentRun, now: Date): boolean => !!run.startedAt && now.getTime() - Date.parse(run.startedAt) > MAX_JOB_MINUTES * 60_000;

const key = (u: string) => u.trim().toLowerCase().replace(/[#?].*$/, '').replace(/\/+$/, '');

/** The next results to screen: not handled before, no repeats inside the answer, at most `size`. `left` is how many unhandled results remain after this batch. */
export function takeBatch<T extends { url: string }>(items: T[], handled: string[], size = BATCH): { batch: T[]; left: number } {
  const done = new Set(handled.map(key));
  const fresh: T[] = [];
  for (const it of items) {
    const k = key(it.url);
    if (!k || done.has(k)) continue;
    done.add(k);
    fresh.push(it);
  }
  return { batch: fresh.slice(0, size), left: Math.max(0, fresh.length - size) };
}

/** Adds links to the handled list, keeping only the newest MAX_HANDLED. */
export const markHandled = (handled: string[], urls: string[]): string[] => [...handled, ...urls.map((u) => u.trim())].slice(-MAX_HANDLED);

/** The phrases for this run: a window of `size` phrases that moves on every run, so run 2 starts where run 1 stopped. Wraps around. */
export function sliceOf(phrases: string[], round: number, size = SLICE_SIZE): string[] {
  const list = [...new Set(phrases.map((p) => p.trim()).filter(Boolean))];
  if (list.length <= size) return list;
  const start = (Math.max(1, round) - 1) * size % list.length;
  return Array.from({ length: size }, (_, i) => list[(start + i) % list.length]);
}

/** The line added to the agent's brief, or an empty string when there are no phrases. */
export const sliceLine = (phrases: string[]): string =>
  phrases.length ? `START WITH THESE SHORT OPENERS THIS RUN (one per search, each with the place), then bring in others of your own: ${phrases.map((p) => `"${p}"`).join(', ')}.` : '';
