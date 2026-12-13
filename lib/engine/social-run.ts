import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { screenLead } from './check-intent';
import { parseXPost } from './social';
import { searchXPosts } from './firecrawl';
import { pickDue } from './x-pick';
import { xWindow } from './x-window';
import { nextStatus, type Status } from './x-cycle-calc';
import { isPaused, setPaused, haltReason } from './control';
import { creditsLeft } from './budget';
import { logActivity } from './activity';
import { logEvent, type EventKind } from './events';
import { heldFromXPost } from './held';
import { detectCity } from './cities';

export const QUERIES_PER_SLICE = 8; // each call can take about 5 seconds; the route allows 60
const CREDIT_ALARM = 300; // an X slice using more than this pauses the engine and alerts the owner
const ERROR_STREAK = 3; // this many failed searches in a row pauses the engine and alerts the owner
const STALE_HOURS = 20; // a new (trial) query is searched again after this long; winners come back sooner (x-pick)
// Feature 053: stop starting new searches after this long, so the step always ends before the 60 second limit and never leaves a research stuck.
const BUDGET_MS = 40_000;
const say = (m: string) => logActivity('x', m);

// Supabase errors are plain objects, not Error instances; this keeps their message readable in alerts.
const errText = (e: unknown): string => {
  if (e instanceof Error) return e.message;
  if (typeof e === 'object' && e !== null && 'message' in e) return String((e as { message: unknown }).message);
  try { return JSON.stringify(e); } catch { return String(e); }
};

/** One slice of the X batch (rule 9: all sources every cycle, productive ones first, quiet ones last). Feature 072: a post rejected for doubt (no clear request, too old, weak) is kept as an Unclear lead; reposts, bots, adverts and sellers are still rejected. Feature 073d: a rejected post keeps its text and poster in rejected_items. Feature 078: a post that names one other Nigerian city is no longer thrown away as "not Port Harcourt"; it goes through the same checks and is stored with its real city. The feed only shows a user their own city, so it stays hidden from users. It does not count as a saved Port Harcourt lead and does not promote the search. */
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
    await say(`X: ${due.length} searches ready for this round (${due.filter((d) => d.status === 'winner').length} winners, ${due.filter((d) => d.status === 'trial').length} trials).`);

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
        const { from, to } = xWindow(Number(s.tries ?? 0), now);
        await say(`X search (${from} to ${to}): ${query}`);
        const r = await searchXPosts(query, from, to);
        failRun = 0;
        searched += 1;
        credits += r.credits;
        const urls = r.posts.map((p) => p.url);
        const [a, b] = await Promise.all([
          db.from('leads').select('source_url').in('source_url', urls),
          db.from('rejected_items').select('url').in('url', urls),
        ]);
        const seen = new Set([...(a.data ?? []).map((x) => x.source_url as string), ...(b.data ?? []).map((x) => x.url as string)]);
        let fresh = 0, rej = 0, otherKept = 0;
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
            const why = parsed.ok ? 'too weak or too old' : parsed.reason;
            // Feature 078: the post names one other Nigerian city. Run the same checks with that city; if it passes, keep it under that city.
            let keptOther = false;
            if (!parsed.ok && parsed.reason === 'not Port Harcourt') {
              const otherCity = detectCity(post.text);
              if (otherCity) {
                const p2 = parseXPost(post, now, { cityKnown: true, city: otherCity });
                const l2 = await screenLead(p2.ok ? buildLead(p2.lead, now) : null);
                if (l2) {
                  const { error } = await db.from('leads').upsert(l2, { onConflict: 'source_url', ignoreDuplicates: true });
                  if (error) throw error;
                  keptOther = true;
                  otherKept += 1;
                  await say(`KEPT for ${otherCity} (${l2.intent_status}, hidden from Port Harcourt users): ${post.url}`);
                }
              }
            }
            if (!keptOther) {
              const held = heldFromXPost(post, now, why);
              if (held) {
                // Feature 072: doubt, not noise. Keep it for the owner to check.
                const { error } = await db.from('leads').upsert(held, { onConflict: 'source_url', ignoreDuplicates: true });
                if (error) throw error;
                await say(`UNCLEAR, waiting for you (${held.intent_reason}): ${post.url}`);
              } else {
                rejected += 1;
                rej += 1;
                await db.from('rejected_items').insert({
                  url: post.url, reason: why, job_id: jobId,
                  post_text: post.text.replace(/\s+/g, ' ').trim().slice(0, 1000), poster: post.username, // feature 073d
                });
              }
            }
          }
        }
        if (r.posts.length === 0) empty += 1;
        const nx = nextStatus((s.status ?? 'trial') as Status, Number(s.tries ?? 0), found);
        await db.from('sources').update({
          leads_found: Number(s.leads_found ?? 0) + found, last_checked_at: new Date().toISOString(), status: nx.status, tries: nx.tries,
          ...(found > 0 ? { last_found_at: now.toISOString() } : {}),
        }).eq('url', s.url);
        if (s.status !== nx.status) await say(`  query is now ${nx.status}: ${query}`);
        await say(`  result: ${r.posts.length} posts found, ${fresh} new, ${found} saved, ${otherKept} kept for other cities, ${rej} rejected, ${r.credits} credits.${r.shape ? ` (${r.shape})` : ''}`);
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
