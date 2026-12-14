'use server';

import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { recordCredits } from '@/lib/engine/budget';
import { parseXPost } from '@/lib/engine/social';
import { buildLead } from '@/lib/engine/lead';
import { screenLead } from '@/lib/engine/check-intent';
import { dateFromPage } from '@/lib/engine/page-read';
import { thingFromAsk } from '@/lib/engine/ask-phrase';
import { roundCap, startAgent, agentPoll, type AgentItem, type Poll } from '@/lib/engine/agent';
import { buildOpenBrief, buildOpenAllBrief, buildSweepBrief } from '@/lib/engine/agent-open';
import { buildFollowUpBrief } from '@/lib/engine/agent-followup';
import { PRESS_CAP, MIN_CAP, ALL_CAP } from '@/lib/engine/agent-limits';
import { NICHES } from '@/lib/site';
import type { Found } from './everywhere-actions';

// Feature 082. Agent search on the test page. Nothing is saved. The screen starts each agent round, checks on it (and shows its live activity),
// then sends the results here in small batches (each server step must finish inside the page's 60 seconds).
// 082g: every button now sends an OPEN brief (agent-open.ts): the agent chooses its own sites and goes wide.
// 082h: the app's daily credit budget no longer limits an agent round. Only the per-round and per-press caps in agent-limits.ts apply.
// 082i: startAgent picks the Firecrawl key with the most credits left and returns the cap really sent, so the screen shows the true number.
// 082o: startAllNichesAction takes `visited`, the places earlier rounds searched (collected by the screen from the live feed), and puts it in the brief.
// Credits used are still counted (recordCredits) so the daily meter stays true.
const DAYS = 7;
const WEEK = DAYS * 86_400_000;
const NO_DAILY_LIMIT = Number.MAX_SAFE_INTEGER;
const norm = (s: string) => s.trim().toLowerCase();

export type StartResult = { ok: true; jobId: string; cap: number; note?: string } | { ok: false; message: string };
export type ScreenResult = { rows: (Found & { niche: string })[]; dup: number; old: number; hidden: number; unknown: number };

export async function startDeepAction(ask: string, skip: string[], pressLeft: number): Promise<StartResult> {
  await requireAdmin();
  try {
    const thing = thingFromAsk(ask);
    if (!thing) return { ok: false, message: 'Type what you are looking for first, for example: need a plumber.' };
    const cap = roundCap(NO_DAILY_LIMIT, Math.min(Math.max(0, Number(pressLeft) || 0), PRESS_CAP));
    if (cap < MIN_CAP) return { ok: false, message: `Only ${cap} credits are left for this press. Press the button again to start a new one.` };
    const links = (Array.isArray(skip) ? skip : []).filter((u) => typeof u === 'string').map((u) => u.slice(0, 300)).slice(0, 300);
    const { id, cap: sent, note } = await startAgent(buildOpenBrief({ thing, now: new Date(), days: DAYS, skip: links }), cap);
    return { ok: true, jobId: id, cap: sent, note };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'The agent could not start.' };
  }
}

/** One agent round for Port Harcourt. With no `only`, it covers every niche (round 1, or round 2 with phase 'sweep'). With `only` (082f), it is a follow-up round on just those niches.
 *  `visited` (082o) is the short list of places earlier rounds searched. Test page only: nothing is saved. */
export async function startAllNichesAction(skip: string[], pressLeft: number, only: string[] = [], phase: 'open' | 'sweep' = 'open', visited: string[] = []): Promise<StartResult> {
  await requireAdmin();
  try {
    const cap = roundCap(NO_DAILY_LIMIT, Math.min(Math.max(0, Number(pressLeft) || 0), PRESS_CAP), ALL_CAP);
    if (cap < MIN_CAP) return { ok: false, message: `Only ${cap} credits are left for this press. Press the button again to start a new one.` };
    const links = (Array.isArray(skip) ? skip : []).filter((u) => typeof u === 'string').map((u) => u.slice(0, 300)).slice(0, 300);
    const seenPlaces = (Array.isArray(visited) ? visited : []).filter((v) => typeof v === 'string').map((v) => v.replace(/[\r\n]+/g, ' ').trim().slice(0, 60)).filter(Boolean).slice(0, 60);
    const want = new Set((Array.isArray(only) ? only : []).filter((n) => typeof n === 'string'));
    const picked = NICHES.filter((n) => want.has(n.name)).map((n) => ({ name: n.name, text: n.text }));
    const args = { now: new Date(), days: DAYS, skip: links, credits: cap, visited: seenPlaces };
    const all = NICHES.map((n) => ({ name: n.name, text: n.text }));
    // Round 1 is the open search; round 2 (phase 'sweep') goes through every kind of place; later rounds go back to the thin niches. Every round: must-visit list first (082o).
    const brief = picked.length
      ? buildFollowUpBrief({ ...args, niches: picked })
      : phase === 'sweep'
        ? buildSweepBrief({ ...args, niches: all })
        : buildOpenAllBrief({ ...args, niches: all });
    const { id, cap: sent, note } = await startAgent(brief, cap);
    return { ok: true, jobId: id, cap: sent, note };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'The agent could not start.' };
  }
}

/** One look at a job: its state and the new lines of its live activity. When it has ended, the credits it used are counted here, once
 *  (`tail` is the extra look taken after the end to catch late lines; it counts nothing). */
export async function pollDeepAction(jobId: string, since: string, tail: boolean): Promise<Poll> {
  await requireAdmin();
  const r = await agentPoll(String(jobId), String(since ?? ''));
  if (!tail && r.status.state !== 'working' && r.status.credits > 0) await recordCredits('social', r.status.credits);
  return r;
}

/** Checks up to 6 results: skips saved and old ones, runs the request check, then reads the real date from the page. */
export async function screenDeepAction(items: AgentItem[]): Promise<ScreenResult> {
  await requireAdmin();
  const now = new Date();
  const list = (Array.isArray(items) ? items : []).slice(0, 6);
  const out: ScreenResult = { rows: [], dup: 0, old: 0, hidden: 0, unknown: 0 };
  const { data, error } = await createAdminSupabase().from('leads').select('source_url').in('source_url', list.map((i) => i.url));
  if (error) throw new Error(error.message);
  const have = new Set((data ?? []).map((x) => norm(x.source_url as string)));
  for (const it of list) {
    if (have.has(norm(it.url))) { out.dup += 1; continue; }
    const told = it.posted_at ? Date.parse(it.posted_at) : NaN; // the agent's own date: not trusted, only used to skip old ones early
    if (!Number.isNaN(told) && now.getTime() - told > WEEK) { out.old += 1; continue; }
    const parsed = parseXPost({ id: it.url, url: it.url, username: 'web', text: it.quote, created_at: now.toISOString() }, now, { anyCity: true });
    const lead = await screenLead(parsed.ok ? buildLead(parsed.lead, now) : null, { chooseCity: true });
    if (!lead) { out.hidden += 1; continue; }
    // Real scraping: open the page and read the date from it. The page date wins over the agent's date.
    const page = await dateFromPage(it.url, now.getTime());
    const at: number | null = page ? page.at : Number.isNaN(told) ? null : told;
    const how = page ? 'page date' : at ? 'agent date, not confirmed' : '';
    if (at && now.getTime() - at > WEEK) { out.old += 1; continue; }
    if (!at) out.unknown += 1;
    out.rows.push({
      url: it.url,
      verdict: `${lead.intent_status === 'clear' ? 'Looks like a request' : 'Unclear'} (${lead.city})`,
      niche: it.niche,
      text: `${at ? `${new Date(at).toISOString().slice(0, 10)} (${how})` : 'date unknown'}${it.platform ? ` [${it.platform}]` : ''}: ${it.quote.slice(0, 250)}`,
    });
  }
  return out;
}
