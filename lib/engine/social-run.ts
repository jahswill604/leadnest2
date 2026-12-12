import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { screenLead } from './check-intent';
import { parseXPost } from './social';
import { searchXPosts } from './firecrawl';
import { pickDue } from './x-pick';
import { nextStatus, type Status } from './x-cycle-calc';
import { isPaused, setPaused, haltReason } from './control';
import { creditsLeft } from './budget';
import { logActivity } from './activity';
import { logEvent, type EventKind } from './events';

export const QUERIES_PER_SLICE = 8; // each call can take about 5 seconds; the route allows 60
const CREDIT_ALARM = 300; // an X slice using more than this pauses the engine and alerts the owner
const ERROR_STREAK = 3; // this many failed searches in a row pauses the engine and alerts the owner
const STALE_HOURS = 20; // a query is searched again after this long, so every query runs once a day
// Feature 056: an empty search no longer rests for 7 days. The window is now one day, so tomorrow the same query can find new posts.
// (A query is due when last_checked_at is older than STALE_HOURS.)
const EMPTY_REST_HOURS = STALE_HOURS;
// Feature 056 (owner decision 2026-12-12): X is searched over the last 28 days on 2026-12-12 only (a one-off catch-up).
// From the next day on, each run searches only the current day (from_date = to_date = today, UTC), so it picks up posts made that day.
const BACKFILL_DAY = '2026-12-12';
const BACKFILL_DAYS = 28;
// Feature 053: stop starting new searches after this long, so the step always ends before the 60 second limit and never leaves a research stuck.
const BUDGET_MS = 40_000;
const DAY = 86_400_000;
const ymd = (d: Date) => d.toISOString().slice(0, 10);
/** How many days back the X search window starts: 28 on the catch-up day, 0 (today only) after it. */
export const windowDays = (d: Date) => (ymd(d) <= BACKFILL_DAY ? BACKFILL_DAYS : 0);
const say = (m: string) => logActivity('x', m);

// Supabase errors are plain objects, not Error instances; this keeps their message readable in alerts.
const errText = (e: unknown): string => {
  if (e instanceof Error) return e.message;
  if (typeof e === 'object' && e !== null && 'message' in e) return String((e as { message: unknown }).message);
  try { return JSON.stringify(e); } catch { return String(e); }
};

/** One slice of the X batch (rule 9: all sources every cycle, productive ones first, quiet ones last). */
export async function runXSlice(jobId: string) {
  if (await isPaused()) return { ran: false, why: 'paused' };
  const db = createAdminSupabase();
  const t0 = Date.now();
  const now = new Date();
  let checked = 0, saved = 0, rejected = 0, credits = 0, failRun = 0, empty = 0, searched = 0;
  let tripped = false as boolean;
  let halt: 'paused' | 'stopped' | null = null;
  let outOfBudget = false; // today's credits for this source are used up (feature 034): a quiet stop, not an alarm
  const trip = async (kind: EventKind, msg: string) => {
    tripped = true;
    await setPaused(true, msg);
    await logEvent(kind, msg, jobId);
    await say(`PAUSED: ${msg}`);
  };
  try {
    // Feature 060: queries are no longer seeded from a big plan. The weekly cycle (x-cycle.ts) adds them; winners run first (80%), trials get about 20%.
    const cutoff = new Date(now.getTime() - STALE_HOURS * 3_600_000).toISOString();
    const due = await pickDue(db, cutoff, QUERIES_PER_SLICE);
    const from = ymd(new Date(now.getTime() - windowDays(now) * DAY));
    await say(`X: ${due.length} searches ready for this round (${due.filter((d) => d.status === 'winner').length} winners, ${due.filter((d) => d.status === 'trial').length} trials). Window ${from} to ${ymd(now)}.`);

    for (const s of due) {
      halt = await haltReason(jobId);
      if (halt) break;
      if (Date.now() - t0 > BUDGET_MS) {
        await say('X: time budget for this step reached. The next step carries on.');
        break;
      }
      const left = await creditsLeft('social');
      if (left <= 0) {
        outOfBudget = true;
        await say("X: stopped, today's X credits are used up.");
        break;
      }
      const query = String(s.url).slice('x:query:'.length);
      let found = 0;
      try {
        await say(`X search: ${query}`);
        const r = await searchXPosts(query, from, ymd(now));
        failRun = 0;
        searched += 1;
        credits += r.credits;
        const urls = r.posts.map((p) => p.url);
        const [a, b] = await Promise.all([
          db.from('leads').select('source_url').in('source_url', urls),
          db.from('rejected_items').select('url').in('url', urls),
        ]);
        const seen = new Set([...(a.data ?? []).map((x) => x.source_url as string), ...(b.data ?? []).map((x) => x.url as string)]);
        let fresh = 0, rej = 0;
        for (const post of r.posts) {
          if (seen.has(post.url)) continue;
          seen.add(post.url);
          checked += 1;
          fresh += 1;
          const parsed = parseXPost(post, now);
          const lead = await screenLead(parsed.ok ? buildLead(parsed.lead, now) : null);
          if (lead) {
            const { error } = await db.from('leads').upsert(lead, { onConflict: 'source_url', ignoreDuplicates: true });
            if (error) throw error;
            if (lead.intent_status === 'clear') {
              saved += 1;
              found += 1;
              await say(`SAVED lead from X (${lead.temperature}, score ${lead.score}): ${post.url}`);
            } else {
              await say(`UNCLEAR, waiting for you (${lead.intent_reason}): ${post.url}`);
            }
          } else {
            rejected += 1;
            rej += 1;
            await db.from('rejected_items').insert({ url: post.url, reason: parsed.ok ? 'too weak or too old' : parsed.reason, job_id: jobId });
          }
        }
        if (r.posts.length === 0) empty += 1;
        const next = r.posts.length === 0 ? new Date(now.getTime() + (EMPTY_REST_HOURS - STALE_HOURS) * 3_600_000) : now;
        const nx = nextStatus((s.status ?? 'trial') as Status, Number(s.tries ?? 0), found);
        await db.from('sources').update({
          leads_found: Number(s.leads_found ?? 0) + found, last_checked_at: next.toISOString(), status: nx.status, tries: nx.tries,
          ...(found > 0 ? { last_found_at: now.toISOString() } : {}),
        }).eq('url', s.url);
        if (s.status !== nx.status) await say(`  query is now ${nx.status}: ${query}`);
        await say(`  result: ${r.posts.length} posts found, ${fresh} new, ${found} saved, ${rej} rejected, ${r.credits} credits.${r.shape ? ` (${r.shape})` : ''}`);
      } catch (e) {
        failRun += 1; // a failed query is not marked as checked, so it runs again next time
        await say(`X search failed (${failRun} in a row): ${errText(e)}`);
        if (failRun >= ERROR_STREAK) {
          await trip('error_streak', `${failRun} X searches failed in a row. Last: ${errText(e)}`);
          break;
        }
        continue;
      }
      if (credits > CREDIT_ALARM) {
        await trip('alarm', `One X slice used ${credits} credits (alarm is ${CREDIT_ALARM}).`);
        break;
      }
    }
    const status = halt === 'stopped' ? 'stopped' : tripped || halt === 'paused' ? 'paused' : 'done';
    const end = new Date().toISOString();
    await db.from('scrape_jobs').update({ status, checked, saved, rejected, credits_used: credits, finished_at: status === 'paused' ? null : end, updated_at: end }).eq('id', jobId);
    await db.from('scrape_runs').insert({ source: 'x.com', finished_at: end, checked, saved, rejected });
    await say(`X round ${status}: ${searched} searches (${empty} empty), ${checked} new posts read, ${saved} saved, ${credits} credits.`);
    return { ran: true, status, queries: searched, checked, saved, rejected, credits, outOfBudget };
  } catch (e) {
    const msg = errText(e);
    console.error('x slice failed', msg);
    await db.from('scrape_jobs').update({ status: 'failed', error: msg, checked, saved, rejected, credits_used: credits, updated_at: new Date().toISOString() }).eq('id', jobId);
    await logEvent('alarm', `An X slice failed: ${msg}`, jobId);
    await say(`X round FAILED: ${msg}`);
    return { ran: true, error: msg };
  }
}
