'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logEvent } from '@/lib/engine/events';
import { logActivity } from '@/lib/engine/activity';

// Feature 079a: the review screen for the daily new searches. Every action checks the owner again.
// Nothing here deletes a search: a rejected search is kept as 'blacklisted' so it is never added again.
const db = () => createAdminSupabase();
const iso = () => new Date().toISOString();

async function done(message: string) {
  await logEvent('owner_action', message);
  revalidatePath('/admin/searches');
}

/** Manual (false): new daily searches wait as 'proposed' for your review. Automatic (true): they go straight to 'trial'. Turning Automatic on also approves the ones already waiting. */
export async function setNewSearchesAutoAction(on: boolean) {
  await requireAdmin();
  const { error } = await db().from('engine_control').update({ new_searches_auto: on, updated_at: iso() }).eq('id', 1);
  if (error) throw new Error(error.message);
  if (on) {
    const r = await db().from('sources').update({ status: 'trial' }).eq('kind', 'query').eq('status', 'proposed');
    if (r.error) throw new Error(r.error.message);
  }
  await logActivity('research', on ? 'New searches: switched to Automatic (they run without review).' : 'New searches: switched to Manual (they wait for your review).');
  await done(on ? 'Owner switched new searches to Automatic.' : 'Owner switched new searches to Manual.');
}

export async function approveSearchAction(id: string) {
  await requireAdmin();
  const { error } = await db().from('sources').update({ status: 'trial' }).eq('id', id).eq('kind', 'query').eq('status', 'proposed');
  if (error) throw new Error(error.message);
  await done('Owner approved a new search.');
}

export async function approveAllSearchesAction() {
  await requireAdmin();
  const { error } = await db().from('sources').update({ status: 'trial' }).eq('kind', 'query').eq('status', 'proposed');
  if (error) throw new Error(error.message);
  await done('Owner approved all proposed searches.');
}

/** Reject = blacklist with a reason. The row stays, so the same search is never proposed again. */
export async function rejectSearchAction(id: string) {
  await requireAdmin();
  const { error } = await db()
    .from('sources')
    .update({ status: 'blacklisted', blacklisted_at: iso(), blacklist_reason: 'Rejected in review' })
    .eq('id', id)
    .eq('kind', 'query')
    .eq('status', 'proposed');
  if (error) throw new Error(error.message);
  await done('Owner rejected a new search.');
}

/** Unblacklist: the counters start again and the search is a trial again. */
export async function unblacklistSearchAction(id: string) {
  await requireAdmin();
  const { error } = await db()
    .from('sources')
    .update({ status: 'trial', blacklisted_at: null, blacklist_reason: null, runs: 0, tries: 0, misses: 0, platforms_searched: 0, platform_results: {}, leads_found: 0 })
    .eq('id', id)
    .eq('kind', 'query')
    .eq('status', 'blacklisted');
  if (error) throw new Error(error.message);
  await done('Owner unblacklisted a search.');
}
