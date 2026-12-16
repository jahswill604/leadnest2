// Feature 133a. The Firecrawl agent RUNNER for jobs. Server only.
// Mirrors the lead agent runner (lib/engine/agent-run.ts): start one job (cap 100/200/300), read it for free, and once it has ended check its vacancies a few at a time.
// Every vacancy the agent returns is opened and judged by the SAME judge() and filters as the normal search, so the date, the real employer, the location,
// the level and the type are checked against the page itself; nothing the agent says is trusted on its own.
// State: engine_kv `job_agent_run` (the lead agent's AgentRun shape) and `job_agent_search` (what was searched). Log lines start with "Agent:" in the job live feed.
// The employer phone the agent found is shown in the live feed only; job_listings has no phone column yet (next step).
// Feature 133b: pages are read whole (scrapeJobPage), so the posting date is not cut out.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/engine/activity';
import { AllKeysSpentError } from '@/lib/engine/firecrawl';
import { MIN_CAP } from '@/lib/engine/agent-limits';
import { parseAgentRun, startRun, tooLong, takeBatch, markHandled, chooseCap, nextTurn, canFollowUp, type AgentRun } from '@/lib/engine/agent-run-calc';
import { judge, text, list, allowedUrl } from './judge';
import { LEVEL_LABEL, TYPE_LABEL, levelVerdict, typeVerdict, readFoundType, readLevel, readType, experienceOf, type JobLevel, type JobType } from './filters';
import { readJobSearch, nichesFor } from './niches';
import { startJobAgent, pollJobAgent } from './agent-api';
import { scrapeJobPage } from './page';
import { JOB_AGENT_KEY, JOB_AGENT_SEARCH_KEY, JOB_DAYS, buildJobBrief, jobFollowUpPrompt, toRead, type JobItem } from './agent-calc';

type Db = ReturnType<typeof createAdminSupabase>;
export type JobAgentOutcome = 'started' | 'waiting' | 'saving' | 'finished' | 'idle' | 'error';
export interface JobAgentStep { outcome: JobAgentOutcome; why: string }
export type JobSearchInput = { niche: string; country: string; state: string; city: string; remote: boolean; level: string; jobType: string };
type Meta = { runId: string; niches: string[]; place: string; country: string; level: JobLevel; jobType: JobType };

const STEP_MS = 35_000; // no new page is started after this, so the step ends inside the 60 second limit
const BATCH_SIZE = 5; // vacancies checked per step (each needs a page read)
const say = (m: string) => logActivity('jobs', `Agent: ${m}`);
const errText = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e !== null && 'message' in e ? String((e as { message: unknown }).message) : String(e));
/** A database error that comes from the DATA itself (Postgres class 22 or 23) never goes away by trying again. */
const isDataError = (e: unknown) => typeof e === 'object' && e !== null && 'code' in e && /^(22|23)/.test(String((e as { code: unknown }).code));

async function load(db: Db): Promise<AgentRun> {
  const { data } = await db.from('engine_kv').select('value').eq('key', JOB_AGENT_KEY).maybeSingle();
  return parseAgentRun(data?.value);
}
async function save(db: Db, r: AgentRun) {
  const { error } = await db.from('engine_kv').upsert({ key: JOB_AGENT_KEY, value: r }, { onConflict: 'key' });
  if (error) console.error('job agent run not saved', error.message);
}
function parseMeta(v: unknown): Meta | null {
  if (typeof v !== 'object' || v === null) return null;
  const o = v as Record<string, unknown>;
  if (typeof o.runId !== 'string' || !o.runId || typeof o.country !== 'string') return null;
  return {
    runId: o.runId,
    niches: Array.isArray(o.niches) ? o.niches.filter((x): x is string => typeof x === 'string') : [],
    place: typeof o.place === 'string' && o.place ? o.place : o.country,
    country: o.country,
    level: readLevel(o.level),
    jobType: readType(o.jobType),
  };
}
async function loadMeta(db: Db): Promise<Meta | null> {
  const { data } = await db.from('engine_kv').select('value').eq('key', JOB_AGENT_SEARCH_KEY).maybeSingle();
  return parseMeta(data?.value);
}

/** The credits the job used, counted once under source 'agent' (the same source as the lead agent). Never throws. */
async function countCredits(db: Db, n: number) {
  if (n <= 0) return;
  const { error } = await db.rpc('add_credits', { p_day: new Date().toISOString().slice(0, 10), p_source: 'agent', p_n: Math.round(n) });
  if (error) await say(`could not count ${Math.round(n)} credits under 'agent' (${error.message}).`);
}

/** Starts one agent run for the search the owner filled in. Returns a plain sentence for the screen. */
export async function startJobAgentRun(input: JobSearchInput, capIn: unknown): Promise<string> {
  const db = createAdminSupabase();
  const now = new Date();
  const s = readJobSearch(input);
  if (!s) return 'Enter a country.';
  const run = await load(db);
  if (run.phase === 'working') return 'A job agent run is already working. Press Stop agent first.';
  const open = await db.from('job_runs').select('id').in('status', ['queued', 'running']).limit(1);
  if (open.error) throw new Error(open.error.message);
  if (open.data?.length) return 'A normal job search is open. Press Stop first.';
  const niches = nichesFor(s);
  const place = [s.city, s.state, s.country].filter(Boolean).join(', ');
  const cap = chooseCap(capIn);
  const brief = buildJobBrief({ niches, place, remote: s.include_remote, level: LEVEL_LABEL[s.level], jobType: TYPE_LABEL[s.job_type], now, days: JOB_DAYS, credits: cap, skip: run.handled.slice(-150) });
  // The saved vacancies need a job_runs row to belong to. It is marked done at once so the normal search driver leaves it alone.
  const row = await db.from('job_runs').insert({ ...s, status: 'done', finished_at: now.toISOString() }).select('id').single();
  if (row.error) throw new Error(row.error.message);
  try {
    const job = await startJobAgent(brief.slice(0, 10_000), cap, null, s.country);
    const meta: Meta = { runId: row.data.id, niches, place, country: s.country, level: s.level, jobType: s.job_type };
    await db.from('engine_kv').upsert({ key: JOB_AGENT_SEARCH_KEY, value: meta }, { onConflict: 'key' });
    await save(db, { ...startRun(run, job.id, job.cap, now), threadId: job.threadId });
    await say(`run ${run.round + 1} started (effort medium, thread ${job.threadId ? 'open' : 'id not given yet'}), up to ${job.cap} credits, ${niches.length === 1 ? niches[0] : `${niches.length} niches`} in ${place}. ${job.note}`);
    return `Agent started (up to ${job.cap} credits). Keep this page open.`;
  } catch (e) {
    await db.from('job_runs').delete().eq('id', row.data.id);
    await say(`could not start: ${errText(e)}`);
    return `Could not start the agent: ${errText(e)}`;
  }
}

/** Stops reading the open run. NOTE: this only stops the app from reading and saving; the Firecrawl job itself may still run until its credit cap. */
export async function stopJobAgentRun(): Promise<string> {
  const db = createAdminSupabase();
  const run = await load(db);
  if (run.phase !== 'working') return 'No job agent run is open.';
  await save(db, { ...run, phase: 'idle', jobId: null, finishedAt: new Date().toISOString(), note: 'stopped by you' });
  await say('stopped by you. The Firecrawl job may still use its credits until it ends.');
  return 'Stopped reading the agent run.';
}

/** Screens one vacancy the agent returned and saves it. Mirrors runJobStep in run.ts. Throws only on a database error or when Firecrawl cannot be used right now. */
async function saveItem(db: Db, it: JobItem, meta: Meta, now: Date): Promise<'saved' | 'review' | 'skipped'> {
  const url = it.url;
  const label = `${text(it.title, 80) || url.slice(0, 80)}${text(it.employer_name, 60) ? ` at ${text(it.employer_name, 60)}` : ''}`;
  if (!allowedUrl(url)) { await say(`skipped ${label}: link cannot be opened (LinkedIn and Indeed are not read)`); return 'skipped'; }
  const known = await db.from('job_listings').select('listing_url').eq('listing_url', url).limit(1);
  if (known.error) throw known.error;
  if (known.data?.length) { await say(`skipped ${label}: already saved`); return 'skipped'; }
  let page: string;
  try {
    page = await scrapeJobPage(url);
  } catch (e) {
    if (e instanceof AllKeysSpentError || /per-minute limit/.test(errText(e))) throw e;
    await say(`skipped ${label}: could not open the page (${errText(e).slice(0, 100)})`);
    return 'skipped';
  }
  const got = toRead(it, meta.country);
  const v = judge(got, page, now);
  if (v.status === 'skip') { await say(`skipped ${label}: ${v.reason}`); return 'skipped'; }
  const exp = experienceOf(text(got.title), page.slice(0, 9000));
  const found = readFoundType(got.job_type);
  const lv = levelVerdict(meta.level, exp);
  const ty = typeVerdict(meta.jobType, found);
  if (!lv.keep || !ty.keep) { await say(`skipped ${label}: ${lv.reason ?? ty.reason}`); return 'skipped'; }
  const flags = [lv.flag, ty.flag].filter((x): x is string => !!x);
  const employer = text(got.employer_name);
  const apply = text(got.apply_url, 500);
  const niche = meta.niches.length === 1 ? meta.niches[0]! : meta.niches.find((n) => n === it.niche) ?? (text(it.niche, 60) || 'Other');
  const saved = await db.from('job_listings').upsert({
    run_id: meta.runId, niche, title: text(got.title), employer_name: employer || null, posted_by: null,
    employer_type: got.employer_type === 'employer' && v.reason !== 'employer not confirmed' ? 'employer' : 'unclear',
    fingerprint: employer ? [employer, got.title, got.city].map((x) => text(x).toLowerCase()).join('|') : url,
    country: text(got.country) || meta.country, state: text(got.state) || null, city: text(got.city) || null, is_remote: got.is_remote === true,
    posted_on: text(got.posted_on, 10), listing_url: url, apply_url: allowedUrl(apply) && page.includes(apply) ? apply : null,
    description: text(got.description, 2000), responsibilities: list(got.responsibilities), requirements: list(got.requirements),
    job_type: found, level: exp, flags, status: v.status, reason: v.reason,
  }, { onConflict: 'fingerprint', ignoreDuplicates: true }).select('id');
  if (saved.error) throw saved.error;
  if (!saved.data?.length) { await say(`skipped ${label}: already saved`); return 'skipped'; }
  const phone = text(it.employer_phone, 40);
  const phoneNote = phone ? ` Phone the agent found: ${phone}${text(it.phone_source, 150) ? ` (source ${text(it.phone_source, 150)})` : ''}. Not saved yet, check it yourself.` : '';
  if (v.status === 'live') { await say(`SAVED ${label}.${phoneNote}`); return 'saved'; }
  await say(`UNCLEAR, waiting for you: ${label} (${v.reason}).${phoneNote}`);
  return 'review';
}

/** One bounded step: read the open job (free); once it has ended, check its vacancies a few at a time; then maybe ask the same thread for more. */
export async function runJobAgentStep(): Promise<JobAgentStep> {
  const db = createAdminSupabase();
  const started = Date.now();
  const now = new Date();
  let run = await load(db);
  if (run.phase === 'idle') return { outcome: 'idle', why: 'No job agent run is open.' };
  try {
    const meta = await loadMeta(db);
    if (!meta) {
      await say('the search settings were lost, closing the run.');
      await save(db, { ...run, phase: 'idle', jobId: null, finishedAt: now.toISOString(), note: 'closed: settings lost' });
      return { outcome: 'finished', why: 'The run was closed because its search settings were lost.' };
    }
    const poll = await pollJobAgent(run.jobId as string, run.since ?? '');
    const st = poll.status;
    for (const l of poll.lines.slice(0, 12)) await say(`${l.who === 'main' ? '' : `[${l.who}] `}${l.text}`);
    const newest = poll.lines.length ? poll.lines[poll.lines.length - 1]!.at : run.since;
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
    // done, or stopped at its cap: check what it gathered. Credits are counted once.
    if (!run.counted) {
      await countCredits(db, st.credits);
      await say(`job ${st.state}: ${st.items.length} vacancies returned, ${st.credits} credits used.${st.note ? ` ${st.note}` : ''}`);
      run = { ...run, counted: true, credits: run.credits + st.credits };
    }
    const { batch, left } = takeBatch(st.items, run.handled, BATCH_SIZE);
    let saved = 0;
    let review = 0;
    const done: string[] = [];
    for (const it of batch) {
      if (Date.now() - started > STEP_MS) break;
      try {
        const r = await saveItem(db, it, meta, now);
        if (r === 'saved') saved += 1;
        if (r === 'review') review += 1;
        done.push(it.url);
      } catch (e) {
        if (isDataError(e)) {
          await say(`dropped ${it.url}: the database refused it (${errText(e)}).`);
          done.push(it.url);
          continue;
        }
        await say(`could not check ${it.url} (${errText(e)}), it is tried again next step.`);
        break;
      }
    }
    run = { ...run, handled: markHandled(run.handled, done), saved: run.saved + saved, unclear: run.unclear + review, turnNew: run.turnNew + done.length };
    if (left > 0 || done.length < batch.length) {
      await save(db, run);
      return { outcome: 'saving', why: `Saved ${saved}, ${review} to check; ${left + (batch.length - done.length)} vacancies still to check.` };
    }
    // The same-thread follow-up: if this turn found something new, ask the same agent for more.
    if (st.state === 'done' && canFollowUp(run, MIN_CAP)) {
      try {
        const job = await startJobAgent(jobFollowUpPrompt(run.handled.length, meta.place), run.cap - run.credits, run.threadId, meta.country);
        await say(`follow-up ${run.followups + 1} started in the same thread, up to ${job.cap} more credits. ${job.note}`);
        await save(db, nextTurn(run, job.id, now));
        return { outcome: 'started', why: `Follow-up ${run.followups + 1} started (same thread).` };
      } catch (e) {
        await say(`no follow-up (${errText(e)}), finishing the run.`);
      }
    }
    await say(`run ${run.round} finished: ${run.saved} saved, ${run.unclear} to check, ${run.credits} credits.`);
    await save(db, { ...run, phase: 'idle', jobId: null, finishedAt: now.toISOString(), note: `${run.saved} saved, ${run.unclear} to check` });
    return { outcome: 'finished', why: `Agent run finished: ${run.saved} vacancies saved, ${run.unclear} to check.` };
  } catch (e) {
    await say(`error: ${errText(e)}`);
    return { outcome: 'error', why: errText(e) };
  }
}
