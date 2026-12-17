// Feature 084d. The Firecrawl agent RUNNER that SAVES leads (agent.ts and the Deep search test page save nothing).
// ONE bounded step per call: start a job (cap 100/200/300, default 100) when none is working, otherwise read it (free), and once it has ended
// screen its results BATCH at a time and save them to `leads`, the same way the web search does (72 hour window, doubtful ones go to Unclear).
// 084d3: it follows Firecrawl's own guide (agent-thread.ts): effort medium, a thread, the agent's work shown in the live log, and up to 2 follow-ups in the SAME thread
// while a turn still finds something new. State: public.engine_kv key `agent_run` (rules in agent-run-calc.ts). Credits are counted when each job ends, under source 'agent'
// (the agent is paid separately from the daily search cap and from Market Square / X). Log lines start with "Agent:".
// 133: a real request that names no city is no longer skipped as "not Port Harcourt". It is saved as unclear with the city "Unknown" (never Port Harcourt).
// NOT known: whether Firecrawl hands back partial results while a job is still working (readStatus gives none then), so results are saved when the job ends.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { screenLead } from './check-intent';
import { parseXPost } from './social';
import { dateFromPage } from './page-read';
import { isPaused } from './control';
import { logActivity } from './activity';
import { PORT_HARCOURT } from './cities';
import type { AgentItem } from './agent';
import { startJob, pollJob } from './agent-thread';
import { MIN_CAP } from './agent-limits';
import { buildOpenAllBrief, alreadyFound } from './agent-open';
import { OPENER_PREFIX, SEARCH_WINDOW_HOURS, platformOf, tooOld } from './catchall-calc';
import { siteOf, profileOf } from './catchall-state';
import { NICHES } from '../site';
import {
  AGENT_RUN_KEY, parseAgentRun, canStart, startRun, tooLong, takeBatch, markHandled, sliceOf, sliceLine, chooseCap, nextTurn, canFollowUp, followUpPrompt, type AgentRun,
} from './agent-run-calc';

type Db = ReturnType<typeof createAdminSupabase>;
export type AgentOutcome = 'started' | 'waiting' | 'saving' | 'finished' | 'idle' | 'halted' | 'error';
export interface AgentStep { outcome: AgentOutcome; why: string }

const DAYS = SEARCH_WINDOW_HOURS / 24; // every engine keeps posts for 72 hours (owner, 2026-12-14)
const PROMPT_LIMIT = 9_900;
const say = (m: string) => logActivity('research', `Agent: ${m}`);
const errText = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e !== null && 'message' in e ? String((e as { message: unknown }).message) : String(e));
/** Feature 091: a database error that comes from the DATA itself (Postgres class 22 or 23: bad value, constraint) never goes away by trying again. */
const isDataError = (e: unknown) => typeof e === 'object' && e !== null && 'code' in e && /^(22|23)/.test(String((e as { code: unknown }).code));

async function load(db: Db): Promise<AgentRun> {
  const { data } = await db.from('engine_kv').select('value').eq('key', AGENT_RUN_KEY).maybeSingle();
  return parseAgentRun(data?.value);
}

async function save(db: Db, r: AgentRun) {
  const { error } = await db.from('engine_kv').upsert({ key: AGENT_RUN_KEY, value: r }, { onConflict: 'key' });
  if (error) console.error('agent run not saved', error.message);
}

/** The short phrases the web search already knows, best first. The agent gets a different slice of them each run. */
async function phrases(db: Db): Promise<string[]> {
  const { data } = await db.from('sources').select('url, leads_found').eq('platform', 'catchall').eq('kind', 'query');
  return (data ?? [])
    .sort((a, b) => Number(b.leads_found ?? 0) - Number(a.leads_found ?? 0))
    .map((r) => String(r.url).slice(OPENER_PREFIX.length));
}

/** The credits the job used, counted once under source 'agent'. Never throws. */
async function countCredits(db: Db, n: number) {
  if (n <= 0) return;
  const { error } = await db.rpc('add_credits', { p_day: new Date().toISOString().slice(0, 10), p_source: 'agent', p_n: Math.round(n) });
  if (error) await say(`could not count ${Math.round(n)} credits under 'agent' (${error.message}).`);
}

/** Screens one result and saves it. Returns what it became. Throws only on a database error (the result is then tried again next step). */
async function saveItem(db: Db, it: AgentItem, now: Date): Promise<'saved' | 'unclear' | 'kept' | 'dropped'> {
  const url = it.url.trim();
  const told = it.posted_at ? Date.parse(it.posted_at) : NaN; // the agent's own date, not trusted
  if (!Number.isNaN(told) && tooOld(told, now)) { await say(`skipped (too old, agent date): ${url}`); return 'dropped'; }
  const page = await dateFromPage(url, now.getTime()); // the date read from the page itself wins
  const at: number | null = page ? page.at : Number.isNaN(told) ? null : told;
  if (at && tooOld(at, now)) { await say(`skipped (too old, ${page ? 'page date' : 'agent date'}): ${url}`); return 'dropped'; }
  const postedAt = new Date(Math.min(at ?? now.getTime(), now.getTime())).toISOString();
  const parsed = parseXPost({ id: url, username: 'poster', url, text: it.quote, created_at: postedAt }, now, { anyCity: true, allowNoCity: true, windowHours: SEARCH_WINDOW_HOURS });
  if (!parsed.ok) { await say(`skipped (${parsed.reason}): ${url}`); return 'dropped'; }
  const prof = profileOf(url);
  const row = buildLead({ ...parsed.lead, platform: siteOf(platformOf(url)), contact: prof?.profile ?? url, contactKind: 'profile' }, now, SEARCH_WINDOW_HOURS);
  if (row) row.poster = prof ? `@${prof.handle}` : null;
  let lead = await screenLead(row, { chooseCity: true });
  if (!lead) { await say(`skipped (too weak or too old): ${url}`); return 'dropped'; }
  // Feature 133: a post with no date, or one that names no city, is never called clear. It waits in Unclear (city "Unknown", never Port Harcourt) until someone says where it is.
  const doubts = [!at ? 'no date shown, check it is recent' : '', parsed.lead.cityUnknown ? 'no city named, check where it is' : ''].filter(Boolean);
  if (doubts.length && lead.intent_status === 'clear') lead = { ...lead, intent_status: 'unclear', intent_reason: doubts.join('; ') };
  const { error } = await db.from('leads').upsert(lead, { onConflict: 'source_url', ignoreDuplicates: true });
  if (error) throw error;
  if (lead.intent_status !== 'clear') { await say(`UNCLEAR, waiting for you (${lead.intent_reason}): ${url}`); return 'unclear'; }
  if (lead.city !== PORT_HARCOURT) { await say(`KEPT for ${lead.city} (clear, hidden from Port Harcourt users): ${url}`); return 'kept'; }
  await say(`SAVED lead from ${platformOf(url)} (${lead.temperature}, score ${lead.score}): ${url}`);
  return 'saved';
}

async function begin(db: Db, run: AgentRun, now: Date, cap: number): Promise<{ run: AgentRun; step: AgentStep }> {
  const all = NICHES.map((n) => ({ name: n.name, text: n.text }));
  const slice = sliceOf(await phrases(db), run.round + 1);
  const base = buildOpenAllBrief({ niches: all, now, days: DAYS, skip: [], credits: cap });
  const withSlice = [base, sliceLine(slice)].filter(Boolean).join('\n\n');
  const brief = [withSlice, alreadyFound(run.handled.slice(-150), PROMPT_LIMIT - withSlice.length - 2)].filter(Boolean).join('\n\n');
  const { id, threadId, cap: sent, note } = await startJob(brief.slice(0, 10_000), cap);
  await say(`run ${run.round + 1} started (effort medium, thread ${threadId ? 'open' : 'id not given yet'}), up to ${sent} credits, ${slice.length} starting phrases. ${note}`);
  return { run: { ...startRun(run, id, sent, now), threadId }, step: { outcome: 'started', why: `Agent run started (up to ${sent} credits).` } };
}

/** One step. `manual` is the owner's press (starts a run at once). `cap` is only used when a run starts. */
export async function runAgentStep(opts: { now?: Date; manual?: boolean; cap?: number; start?: boolean } = {}): Promise<AgentStep> {
  const db = createAdminSupabase();
  const now = opts.now ?? new Date();
  if (await isPaused()) return { outcome: 'halted', why: 'The engine is paused.' };
  let run = await load(db);
  try {
    if (run.phase === 'idle') {
      if (opts.start === false) return { outcome: 'idle', why: 'No agent run is open.' };
      const ok = canStart(run, now, !!opts.manual);
      if (!ok.ok) return { outcome: 'idle', why: ok.why };
      const b = await begin(db, run, now, chooseCap(opts.cap));
      await save(db, b.run);
      return b.step;
    }
    // A job is open: read it (free).
    const poll = await pollJob(run.jobId as string, run.since ?? '');
    const st = poll.status;
    // What the agent is doing, in the live log (its plans, searches and pages opened).
    for (const l of poll.lines.slice(0, 12)) await say(`${l.who === 'main' ? '' : `[${l.who}] `}${l.text}`);
    const newest = poll.lines.length ? poll.lines[poll.lines.length - 1].at : run.since;
    if (poll.lines.length > 12) await say(`(${poll.lines.length - 12} more lines of its work not shown)`);
    if ((poll.threadId && poll.threadId !== run.threadId) || newest !== run.since) run = { ...run, threadId: poll.threadId ?? run.threadId, since: newest };
    if (st.state === 'working') {
      if (tooLong(run, now)) {
        await say('the job has been working too long, giving up on it.');
        await save(db, { ...run, phase: 'idle', jobId: null, finishedAt: now.toISOString(), note: 'gave up: too slow' });
        return { outcome: 'finished', why: 'The agent job took too long and was dropped.' };
      }
      await save(db, run);
      return { outcome: 'waiting', why: `The agent is still working (${st.credits} credits so far).` };
    }
    if (st.state === 'failed') {
      await say(`the job failed: ${st.error ?? 'unknown error'}`);
      await countCredits(db, run.counted ? 0 : st.credits);
      await save(db, { ...run, phase: 'idle', jobId: null, finishedAt: now.toISOString(), counted: true, note: `failed: ${st.error ?? 'unknown'}` });
      return { outcome: 'finished', why: `The agent job failed: ${st.error ?? 'unknown error'}` };
    }
    // done or stopped (cap reached): save what it gathered. Credits are counted once.
    if (!run.counted) {
      await countCredits(db, st.credits);
      await say(`job ${st.state}: ${st.items.length} results, ${st.credits} credits used.${st.note ? ` ${st.note}` : ''}`);
      run = { ...run, counted: true, credits: run.credits + st.credits };
    }
    const { batch, left } = takeBatch(st.items, run.handled);
    let saved = 0;
    let unclear = 0;
    const done: string[] = [];
    for (const it of batch) {
      try {
        const r = await saveItem(db, it, now);
        if (r === 'saved') saved += 1;
        if (r === 'unclear') unclear += 1;
        done.push(it.url);
      } catch (e) {
        if (isDataError(e)) {
          // Feature 091: the database refuses this result for good. Mark it handled so one bad result cannot hold the run (and the lock) for ever.
          await say(`dropped ${it.url}: the database refused it (${errText(e)}).`);
          done.push(it.url);
          continue;
        }
        await say(`could not save ${it.url} (${errText(e)}), it is tried again next step.`);
        break;
      }
    }
    run = { ...run, handled: markHandled(run.handled, done), saved: run.saved + saved, unclear: run.unclear + unclear, turnNew: run.turnNew + done.length };
    if (left > 0 || done.length < batch.length) {
      await save(db, run);
      return { outcome: 'saving', why: `Saved ${saved}, ${unclear} unclear; ${left + (batch.length - done.length)} results still to check.` };
    }
    // The guide's "same thread" step: if this turn found something new, ask the same agent for more (it still has its pages and results).
    if (st.state === 'done' && canFollowUp(run, MIN_CAP)) {
      try {
        const slice = sliceOf(await phrases(db), run.round + run.followups + 1);
        const job = await startJob(followUpPrompt(run.handled.length, slice), run.cap - run.credits, run.threadId);
        await say(`follow-up ${run.followups + 1} started in the same thread, up to ${job.cap} more credits. ${job.note}`);
        await save(db, nextTurn(run, job.id, now));
        return { outcome: 'started', why: `Follow-up ${run.followups + 1} started (same thread).` };
      } catch (e) {
        await say(`no follow-up (${errText(e)}), finishing the run.`);
      }
    }
    await say(`run ${run.round} finished: ${run.saved} saved, ${run.unclear} unclear, ${run.credits} credits.`);
    await save(db, { ...run, phase: 'idle', jobId: null, finishedAt: now.toISOString(), note: `${run.saved} saved, ${run.unclear} unclear` });
    return { outcome: 'finished', why: `Agent run finished: ${run.saved} new leads, ${run.unclear} to check.` };
  } catch (e) {
    await say(`error: ${errText(e)}`);
    return { outcome: 'error', why: errText(e) };
  }
}
