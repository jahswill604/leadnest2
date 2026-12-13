import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { screenLead } from './check-intent';
import { parseRequestPage } from './parse';
import { listMarketSquare } from './ms-list';
import { scrapeMarkdown, PageGoneError } from './firecrawl';
import { isPaused, setPaused, haltReason } from './control';
import { creditsLeft } from './budget';
import { logActivity } from './activity';
import { logEvent, type EventKind } from './events';
import { heldFromMarketPage, reconcileMarketSquare } from './held';

export const SLICE_PAGES = 12; // small enough to finish inside 60 seconds; the server chains the next slice
const CREDIT_ALARM = 100;
const ERROR_STREAK = 5;
// Feature 053: stop starting new pages after this long, so the step always ends before the 60 second limit and never leaves a research stuck.
const BUDGET_MS = 40_000;

const errText = (e: unknown) => (e instanceof Error ? e.message : (e as { message?: string })?.message ?? String(e));
// Feature 051: only a page that Firecrawl read and whose own status was 404 or 410 counts as deleted.
const isGone = (e: unknown) => e instanceof PageGoneError;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const short = (u: string) => {
  try { return decodeURIComponent(u.split('/').filter(Boolean).pop() ?? u).slice(0, 70); } catch { return u.slice(-70); }
};
const say = (m: string) => logActivity('websites', m);

// Feature 040: a page is "known" only when its full copy is kept, or it is deleted.
async function knownUrls() {
  const db = createAdminSupabase();
  const out = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('market_listings').select('url').range(from, from + 999);
    if (error) throw error;
    for (const r of data ?? []) out.add(r.url as string);
    if (!data || data.length < 1000) break;
  }
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('rejected_items').select('url').like('reason', 'page gone%').range(from, from + 999);
    if (error) throw error;
    for (const r of data ?? []) out.add(r.url as string);
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** One slice of Market Square. Every page read is kept in market_listings; matches also become leads. New pages are read once. Feature 068a: it stops when its share of today's credits is used up (budget-calc WEBSITES_SHARE), so it cannot starve the X and other-platform searches. Feature 070a: the list comes from ms-list.ts (sitemap with Firecrawl fallback, newest first, every count logged). Feature 072: a page the rules would drop (too old, weak, job post, no contact) is kept as an Unclear lead instead, and pages kept earlier but missing from leads are added to Unclear at the start of each slice. */
export async function runMarketSquareSlice(existingJobId?: string) {
  if (await isPaused()) return { ran: false, why: 'paused' };
  const db = createAdminSupabase();
  const t0 = Date.now();
  const now = new Date();
  const jobId = (existingJobId ??
    (await db.from('scrape_jobs').insert({ niche: 'all', batch: 'websites', status: 'running', started_at: now.toISOString() }).select('id').single()).data?.id) as string;
  let checked = 0, saved = 0, rejected = 0, credits = 0, failRun = 0;
  let tripped = false as boolean;
  let halt: 'paused' | 'stopped' | null = null;
  let outOfBudget = false; // Market Square's share of today's credits is used up: a quiet stop, not an alarm

  const trip = async (kind: EventKind, msg: string) => {
    tripped = true;
    await setPaused(true, msg);
    await logEvent(kind, msg, jobId);
    await say(`PAUSED: ${msg}`);
  };

  try {
    // Feature 072: costs no credits. Every saved page must be in leads (clear or unclear) or deleted by the owner.
    try { await reconcileMarketSquare(db, now, say); } catch (e) { await say(`Market Square check failed: ${errText(e)}`); }
    // Feature 068a: check the share BEFORE the sitemap is read, so a used-up day costs nothing.
    if ((await creditsLeft('websites')) <= 0) {
      outOfBudget = true;
      await say("Market Square: its share of today's credits is used up. It carries on tomorrow.");
    }
    const known = outOfBudget ? new Set<string>() : await knownUrls();
    if (!outOfBudget) await say('Market Square: reading the list of all listings.');
    const all = outOfBudget ? [] : await listMarketSquare(known, now, say);
    const urls = all.slice(0, SLICE_PAGES);
    if (!outOfBudget) {
      await say(urls.length ? `Market Square: ${all.length} listings still to read, taking ${urls.length} now.` : 'Market Square: nothing new to read right now.');
    }
    for (const url of urls) {
      halt = await haltReason(jobId);
      if (halt) break;
      if (Date.now() - t0 > BUDGET_MS) {
        await say('Market Square: time budget for this step reached. The next step carries on.');
        break;
      }
      if ((await creditsLeft('websites')) <= 0) {
        outOfBudget = true;
        await say("Market Square: its share of today's credits is used up. It carries on tomorrow.");
        break;
      }
      await pause(300);
      // Feature 042: no HEAD pre-check. The site answered it with 'not found' for live pages.
      credits += 1;
      try {
        await say(`Reading page (1 credit): ${short(url)}`);
        const page = await scrapeMarkdown(url);
        checked += 1;
        const parsed = parseRequestPage(url, page, now);
        let lead = await screenLead(parsed.ok ? buildLead(parsed.lead, now) : null);
        // Feature 072: the rules said no, but the owner wants to see it: keep it as Unclear with the reason.
        if (!lead) lead = heldFromMarketPage(url, page, now, parsed.ok ? 'too weak or too old' : parsed.reason);
        if (lead) {
          const { error } = await db.from('leads').upsert(lead, { onConflict: 'source_url', ignoreDuplicates: true });
          if (error) throw error;
        }
        const { error: keepError } = await db.from('market_listings').upsert({ url, content: page }, { onConflict: 'url' });
        if (keepError) throw keepError;
        failRun = 0;
        if (lead?.intent_status === 'clear') {
          saved += 1;
          await say(`SAVED lead (${lead.city}, ${lead.temperature}): ${short(url)}`);
        } else if (lead) {
          await say(`UNCLEAR, waiting for you (${lead.intent_reason}): ${short(url)}`);
        } else {
          await say(`Kept in database, older than 28 days or no text (${parsed.ok ? 'too weak or too old' : parsed.reason}): ${short(url)}`);
        }
      } catch (e) {
        if (isGone(e)) {
          rejected += 1;
          await db.from('rejected_items').insert({ url, reason: 'page gone (404 or 410)', job_id: jobId });
          await say(`Page was deleted: ${short(url)}`);
          continue;
        }
        failRun += 1; // not kept, so it is tried again later
        console.error('listing failed', url, errText(e));
        await say(`ERROR (${failRun} in a row) on ${short(url)}: ${errText(e)}`);
        if (failRun >= ERROR_STREAK) {
          await trip('error_streak', `${failRun} failures in a row. Last: ${errText(e)}`);
          break;
        }
      }
      if (credits > CREDIT_ALARM) {
        await trip('alarm', `One slice used ${credits} credits.`);
        break;
      }
    }
    const status = halt === 'stopped' ? 'stopped' : tripped || halt === 'paused' ? 'paused' : 'done';
    const end = new Date().toISOString();
    await db.from('scrape_jobs').update({ status, checked, saved, rejected, credits_used: credits, finished_at: status === 'paused' ? null : end, updated_at: end }).eq('id', jobId);
    await db.from('scrape_runs').insert({ source: 'marketsquare.africa', finished_at: end, checked, saved, rejected });
    await say(`Market Square round ${status}: read ${checked}, leads ${saved}, deleted ${rejected}, credits ${credits}.`);
    return { ran: true, status, checked, saved, rejected, credits, outOfBudget };
  } catch (e) {
    const msg = errText(e);
    console.error('engine slice failed', msg);
    await db.from('scrape_jobs').update({ status: 'failed', error: msg, checked, saved, rejected, credits_used: credits, updated_at: new Date().toISOString() }).eq('id', jobId);
    await logEvent('alarm', `A slice failed: ${msg}`, jobId);
    await say(`Market Square round FAILED: ${msg}`);
    return { ran: true, error: msg };
  }
}
