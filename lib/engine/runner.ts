import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { parseRequestPage } from './parse';
import { readSitemapUrls, newRequestUrls } from './sitemap';
import { scrapeMarkdown } from './firecrawl';
import { isPaused, setPaused, haltReason } from './control';
import { creditsLeft } from './budget';
import { logActivity } from './activity';
import { logEvent, type EventKind } from './events';

const SITEMAP = 'https://marketsquare.africa/sitemap.xml';
export const SLICE_PAGES = 20; // one small slice per call; the cron calls again for the next
const CREDIT_ALARM = 100; // one slice using more than this pauses the engine and alerts the owner
const ERROR_STREAK = 5; // this many scrape failures in a row pauses the engine and alerts the owner

const fetchText = async (u: string) => (await fetch(u)).text();

// A deleted page (404 or 410) is not an engine fault: save it as rejected and move on.
const isGone = (e: unknown) => /Firecrawl (404|410)\b/.test(e instanceof Error ? e.message : String(e));

// Feature 038: one gentle plain request (no Firecrawl credit) to see if the page is already deleted.
// Any other answer, an error or a timeout means "not known to be dead", so the page is scraped as before.
async function isDeadPage(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000) });
    return res.status === 404 || res.status === 410;
  } catch {
    return false;
  }
}
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const short = (u: string) => {
  try { return decodeURIComponent(u.split('/').filter(Boolean).pop() ?? u).slice(0, 70); } catch { return u.slice(-70); }
};
const say = (m: string) => logActivity('websites', m);

async function allValues(table: 'leads' | 'rejected_items', col: 'source_url' | 'url') {
  const db = createAdminSupabase();
  const out = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data } = await db.from(table).select(col).range(from, from + 999);
    for (const r of (data ?? []) as Record<string, string>[]) out.add(r[col]);
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** One slice of the Market Square website batch. Pass a job id when the queue already made the job. Returns a one-line summary. */
export async function runMarketSquareSlice(existingJobId?: string) {
  if (await isPaused()) return { ran: false, why: 'paused' };
  const db = createAdminSupabase();
  const now = new Date();
  const jobId = (existingJobId ??
    (
      await db
        .from('scrape_jobs')
        .insert({ niche: 'all', batch: 'websites', status: 'running', started_at: now.toISOString() })
        .select('id')
        .single()
    ).data?.id) as string;
  let checked = 0, saved = 0, rejected = 0, credits = 0, failRun = 0;
  let tripped = false as boolean; // set inside trip(), so TypeScript must not narrow it
  let halt: 'paused' | 'stopped' | null = null;
  let outOfBudget = false; // today's credits for this source are used up (feature 034): a quiet stop, not an alarm

  // The engine pauses itself, writes an alert for the owner, and waits. Nothing is ended or deleted.
  const trip = async (kind: EventKind, msg: string) => {
    tripped = true;
    await setPaused(true, msg);
    await logEvent(kind, msg, jobId);
    await say(`PAUSED: ${msg}`);
  };

  try {
    await say('Market Square: reading the sitemap (list of all request pages).');
    const known = new Set([...(await allValues('leads', 'source_url')), ...(await allValues('rejected_items', 'url'))]);
    const urls = newRequestUrls(await readSitemapUrls(SITEMAP, fetchText), known, SLICE_PAGES);
    await say(urls.length ? `Market Square: ${urls.length} new pages to check this round (never seen before).` : 'Market Square: nothing new in the sitemap, every page was already seen.');
    for (const url of urls) {
      halt = await haltReason(jobId); // owner pressed Pause or Stop
      if (halt) break;
      await pause(300); // gentle on Market Square
      if (await isDeadPage(url)) {
        rejected += 1; // free: deleted pages cost no credit and are never fetched again
        await db.from('rejected_items').insert({ url, reason: 'page gone (404 or 410)', job_id: jobId });
        await say(`Skipped, page was deleted (free): ${short(url)}`);
        continue;
      }
      if ((await creditsLeft('websites')) <= 0) {
        outOfBudget = true;
        await say("Market Square: stopped, today's Market Square credits are used up.");
        break;
      }
      credits += 1;
      let page: string;
      try {
        await say(`Reading page (1 credit): ${short(url)}`);
        page = await scrapeMarkdown(url);
        failRun = 0;
      } catch (e) {
        if (isGone(e)) {
          rejected += 1; // page was deleted: remember it so it is never fetched again
          await db.from('rejected_items').insert({ url, reason: 'page gone (404 or 410)', job_id: jobId });
          await say(`Page was deleted: ${short(url)}`);
          continue;
        }
        failRun += 1; // any other failure is NOT saved as rejected, so it is tried again later
        await say(`Page failed (${failRun} in a row): ${e instanceof Error ? e.message : String(e)}`);
        if (failRun >= ERROR_STREAK) {
          await trip('error_streak', `${failRun} scrape failures in a row. Last: ${e instanceof Error ? e.message : String(e)}`);
          break;
        }
        continue;
      }
      checked += 1;
      const parsed = parseRequestPage(url, page, now);
      const lead = parsed.ok ? buildLead(parsed.lead, now) : null;
      if (lead) {
        const { error } = await db.from('leads').upsert(lead, { onConflict: 'source_url', ignoreDuplicates: true });
        if (error) throw error;
        saved += 1;
        await say(`SAVED lead (${lead.city}, ${lead.temperature}, score ${lead.score}): ${short(url)}`);
      } else {
        rejected += 1;
        const reason = parsed.ok ? 'too weak or too old' : parsed.reason;
        await db.from('rejected_items').insert({ url, reason, job_id: jobId });
        await say(`Rejected (${reason}): ${short(url)}`);
      }
      if (credits > CREDIT_ALARM) {
        await trip('alarm', `One slice used ${credits} credits (alarm is ${CREDIT_ALARM}).`);
        break;
      }
    }
    const status = halt === 'stopped' ? 'stopped' : tripped || halt === 'paused' ? 'paused' : 'done';
    const end = new Date().toISOString();
    await db
      .from('scrape_jobs')
      .update({ status, checked, saved, rejected, credits_used: credits, finished_at: status === 'paused' ? null : end, updated_at: end })
      .eq('id', jobId);
    await db.from('scrape_runs').insert({ source: 'marketsquare.africa', finished_at: end, checked, saved, rejected });
    await say(`Market Square round ${status}: read ${checked}, saved ${saved}, rejected ${rejected}, credits ${credits}.`);
    return { ran: true, status, checked, saved, rejected, credits, outOfBudget };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('engine slice failed', msg);
    await db.from('scrape_jobs').update({ status: 'failed', error: msg, checked, saved, rejected, credits_used: credits, updated_at: new Date().toISOString() }).eq('id', jobId);
    await logEvent('alarm', `A slice failed: ${msg}`, jobId);
    await say(`Market Square round FAILED: ${msg}`);
    return { ran: true, error: msg };
  }
}
