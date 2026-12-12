// Feature 063 and 064: the 'web' job. One slice searches other social platforms, then AI-suggested websites, inside one time budget.
// Feature 070b: a deep web search (Firecrawl web search over Facebook, Instagram, TikTok, Threads, LinkedIn, Nairaland and open public pages) runs between them.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { isPaused, haltReason } from './control';
import { logActivity } from './activity';
import { logEvent } from './events';
import { runOtherPlatforms, type Tally } from './other-run';
import { runDeepSearch } from './deep-search';
import { runSites } from './sites';

const BUDGET_MS = 42_000; // the route allows 60 seconds
const PLATFORM_SHARE_MS = 16_000;
const DEEP_SHARE_MS = 29_000;

export async function runWebSlice(jobId: string) {
  if (await isPaused()) return { ran: false, why: 'paused' };
  const db = createAdminSupabase();
  const t0 = Date.now();
  const tally: Tally = { checked: 0, saved: 0, rejected: 0, credits: 0, searched: 0 };
  try {
    const a = await runOtherPlatforms(db, jobId, t0 + PLATFORM_SHARE_MS, tally);
    const d = a === 'halted' ? 'halted' : await runDeepSearch(db, jobId, t0 + DEEP_SHARE_MS, tally);
    const b = a === 'halted' || d === 'halted' ? 'halted' : await runSites(db, jobId, t0 + BUDGET_MS, tally);
    const halt = await haltReason(jobId);
    const status = halt === 'stopped' ? 'stopped' : halt === 'paused' ? 'paused' : 'done';
    const end = new Date().toISOString();
    await db.from('scrape_jobs').update({ status, checked: tally.checked, saved: tally.saved, rejected: tally.rejected, credits_used: tally.credits, finished_at: status === 'paused' ? null : end, updated_at: end }).eq('id', jobId);
    await db.from('scrape_runs').insert({ source: 'other-social-and-sites', finished_at: end, checked: tally.checked, saved: tally.saved, rejected: tally.rejected });
    await logActivity('research', `Other platforms and sites ${status} (${a}/${d}/${b}): ${tally.searched} searches, ${tally.checked} new posts read, ${tally.saved} saved, ${tally.credits} credits.`);
    return { ran: true, status, ...tally };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('web slice failed', msg);
    await db.from('scrape_jobs').update({ status: 'failed', error: msg, checked: tally.checked, saved: tally.saved, rejected: tally.rejected, credits_used: tally.credits, updated_at: new Date().toISOString() }).eq('id', jobId);
    await logEvent('alarm', `A web slice failed: ${msg}`, jobId);
    await logActivity('research', `Other platforms and sites FAILED: ${msg}`);
    return { ran: true, error: msg };
  }
}
