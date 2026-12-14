// Feature 084d3. Talks to the Firecrawl agent the way Firecrawl's own guide does: effort "medium", exchange { enabled: true, toolkits: [] }, and a THREAD.
// A run is a job; the job's answer carries a `threadId`. A follow-up (POST /v2/agent with that threadId and a new prompt) goes to the same thread, so the agent
// still has the pages it opened and the results it found (the guide's "Same thread" step). Reading a job and its trace is free.
// startAgent / agentPoll in agent.ts are left as they are (the Deep search test page uses them); the runner uses these.
import { AGENT_SCHEMA, keyCredits, rankKeys, readStatus, traceLines, type Poll } from './agent';
import { MIN_CAP } from './agent-limits';

const API = 'https://api.firecrawl.dev/v2/agent';
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const idOf = (j: unknown) => (isObj(j) ? text(j.id) || text(j.jobId) : '');
const threadOf = (j: unknown) => (isObj(j) ? text(j.threadId) || text(j.thread_id) : '');

export type Job = { id: string; threadId: string | null; cap: number; note: string };

/** Starts a job. With no `threadId` it is a new thread on the key with the most credits; with one it is a follow-up on the key that owns that thread. */
export async function startJob(prompt: string, maxCredits: number, threadId?: string | null): Promise<Job> {
  const ks = await import('./key-state');
  const { usable } = await ks.keysToTry();
  let pool = usable.map((k) => ({ k, left: null as number | null, cap: maxCredits }));
  if (!threadId) {
    const lefts = await Promise.all(usable.map(async (k) => ({ k, left: await keyCredits(k.key) })));
    pool = rankKeys(lefts, maxCredits);
    if (!pool.length) {
      const best = lefts.reduce((m, x) => (x.left !== null && x.left > m ? x.left : m), 0);
      throw new Error(lefts.length ? `No Firecrawl key has ${MIN_CAP} credits or more left (the best has ${Math.floor(best)}). Wait for the reset or add a key.` : 'No Firecrawl key has credits left for the agent');
    }
  }
  let busy = 0;
  let last = '';
  for (const r of pool) {
    const k = r.k;
    // The guide's setup. A follow-up sends only what changes: the thread keeps the schema, effort and exchange settings.
    const first = threadId ? { prompt, threadId, maxCredits: r.cap } : { prompt, schema: AGENT_SCHEMA, maxCredits: r.cap, effort: 'medium', exchange: { enabled: true, toolkits: [] }, location: { country: 'NG' } };
    const send = (body: object) => fetch(API, { method: 'POST', headers: { Authorization: `Bearer ${k.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(25_000) });
    let res = await send(first);
    if (res.status === 400 && !threadId) res = await send({ prompt, schema: AGENT_SCHEMA, maxCredits: r.cap, effort: 'medium', exchange: { enabled: true, toolkits: [] } });
    if (res.status === 400 && !threadId) res = await send({ prompt, schema: AGENT_SCHEMA, maxCredits: r.cap });
    if (res.status === 402 || res.status === 401) { await ks.markSpent(k); last = `key ${k.slot}: ${res.status}`; continue; }
    if (res.status === 429) { busy += 1; continue; }
    if (threadId && (res.status === 400 || res.status === 403 || res.status === 404)) { last = `key ${k.slot}: ${res.status} (not its thread)`; continue; } // another team's key
    if (!res.ok) throw new Error(`Agent start failed (${res.status}): ${(await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)}`);
    const json: unknown = await res.json();
    const id = idOf(json);
    if (!id) throw new Error('Agent start gave no job id');
    return { id, threadId: threadOf(json) || threadId || null, cap: r.cap, note: `Key slot ${k.slot}${r.left !== null ? `, about ${Math.floor(r.left)} credits left on it` : ''}.` };
  }
  if (busy > 0) throw new Error(`Firecrawl per-minute limit on ${busy} key(s), try again shortly`);
  throw new Error(threadId ? `No key accepted the follow-up (${last || 'none'})` : 'No Firecrawl key has credits left for the agent');
}

/** Reads a job, its trace, and its thread id. `since` is the time of the newest trace line already shown; lines after it are returned. */
export async function pollJob(id: string, since: string): Promise<Poll & { threadId: string | null }> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Bad job id');
  const { buildPool } = await import('./key-pool');
  for (const k of buildPool(process.env)) {
    const headers = { Authorization: `Bearer ${k.key}` };
    const res = await fetch(`${API}/${id}`, { headers, signal: AbortSignal.timeout(25_000) });
    if (res.status === 404 || res.status === 401) continue;
    if (!res.ok) throw new Error(`Agent status failed (${res.status})`);
    const json: unknown = await res.json();
    const status = readStatus(json);
    let lines = [] as ReturnType<typeof traceLines>;
    try {
      const tr = await fetch(`${API}/${id}/trace`, { headers, signal: AbortSignal.timeout(25_000) });
      if (tr.ok) lines = traceLines(await tr.json());
    } catch { /* the live view is optional */ }
    return { status, lines: since ? lines.filter((l) => l.at > since) : lines, threadId: threadOf(json) || null };
  }
  throw new Error('No key knows this job');
}
