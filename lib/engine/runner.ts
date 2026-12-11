import { createAdminSupabase } from '@/lib/supabase/admin';
import { buildLead } from './lead';
import { parseRequestPage } from './parse';
import { readSitemapUrls, newRequestUrls } from './sitemap';
import { scrapeMarkdown } from './firecrawl';
import { isPaused, setPaused } from './control';

const SITEMAP = 'https://marketsquare.africa/sitemap.xml';
export const SLICE_PAGES = 20; // one small slice per call; the cron calls again for the next
const CREDIT_ALARM = 100; // a single slice using more than this pauses the engine and tells the owner

const fetchText = async (u: string) => (await fetch(u)).text();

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

/** One slice of the Market Square website batch. Returns a one-line summary. */
export async function runMarketSquareSlice() {
  if (await isPaused()) return { ran: false, why: 'paused' };
  const db = createAdminSupabase();
  const now = new Date();
  const { data: job } = await db
    .from('scrape_jobs')
    .insert({ niche: 'all', batch: 'websites', status: 'running', started_at: now.toISOString() })
    .select('id')
    .single();
  const jobId = job?.id as string;
  let checked = 0, saved = 0, rejected = 0, credits = 0;
  try {
    const known = new Set([...(await allValues('leads', 'source_url')), ...(await allValues('rejected_items', 'url'))]);
    const urls = newRequestUrls(await readSitemapUrls(SITEMAP, fetchText), known, SLICE_PAGES);
    for (const url of urls) {
      if (await isPaused()) break; // owner pressed pause mid-slice
      const page = await scrapeMarkdown(url);
      credits += 1;
      checked += 1;
      const parsed = parseRequestPage(url, page, now);
      const lead = parsed.ok ? buildLead(parsed.lead, now) : null;
      if (lead) {
        const { error } = await db.from('leads').upsert(lead, { onConflict: 'source_url', ignoreDuplicates: true });
        if (error) throw error;
        saved += 1;
      } else {
        rejected += 1;
        const reason = parsed.ok ? 'too weak or too old' : parsed.reason;
        await db.from('rejected_items').insert({ url, reason, job_id: jobId });
      }
      if (credits > CREDIT_ALARM) {
        await setPaused(true, `One slice used ${credits} credits (alarm is ${CREDIT_ALARM}).`);
        break;
      }
    }
    await db.from('scrape_jobs').update({ status: 'done', checked, saved, rejected, credits_used: credits, finished_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', jobId);
    await db.from('scrape_runs').insert({ source: 'marketsquare.africa', finished_at: new Date().toISOString(), checked, saved, rejected });
    return { ran: true, checked, saved, rejected, credits };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('engine slice failed', msg);
    await db.from('scrape_jobs').update({ status: 'failed', error: msg, checked, saved, rejected, credits_used: credits, updated_at: new Date().toISOString() }).eq('id', jobId);
    return { ran: true, error: msg };
  }
}
