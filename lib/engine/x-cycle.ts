// Feature 060: the weekly X cycle. Research, generate, clean, trial. One small step at a time (the owner button loops it,
// the 30 minute heartbeat advances it), so no step goes near the 60 second limit.
// 061 change: the AI writes only short ask phrases; phraseToQueries builds every query as "phrase" "Port Harcourt" (or "Portharcourt"),
// the format that found real leads. One generation per cycle, stored under niche 'Ask phrases'.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { searchWeb } from './firecrawl';
import { creditsLeft } from './budget';
import { generateQueries } from './ai-queries';
import { cleanCandidates, cycleDue, phraseToQueries, queryKey, START_PER_NICHE, WEEKLY_PER_NICHE } from './x-cycle-calc';
import { logActivity } from './activity';
import { logEvent } from './events';

const db = () => createAdminSupabase();
const iso = () => new Date().toISOString();
const PREFIX = 'x:query:';
const MARGIN = 10; // ask for a few extra: the clean step throws some away
const NICHE = 'Ask phrases';
export const WEB_SEARCHES = [
  'how Nigerians ask for recommendations on Twitter "abeg who get" "in Port Harcourt"',
  'Nigerian twitter "please recommend" "in Port Harcourt" looking for',
  'Nairaland "who knows" OR "anyone know" "in Port Harcourt" need',
];
const say = (m: string) => logActivity('research', `Weekly X cycle: ${m}`);

export type CycleRow = {
  enabled: boolean; phase: 'idle' | 'running'; target: number; todo: string[];
  examples: { saved: Record<string, string[]>; web: string[] } | null;
  added: number; started_at: string | null; last_run_at: string | null; note: string | null;
};
export type CycleStep = { state: 'idle' | 'running' | 'finished'; note: string; left: number; added: number; wait: number; error?: string };

export async function cycleRow(): Promise<CycleRow> {
  const { data } = await db().from('x_cycle').select('enabled, phase, target, todo, examples, added, started_at, last_run_at, note').eq('id', 1).single();
  return (data ?? { enabled: false, phase: 'idle', target: WEEKLY_PER_NICHE, todo: [], examples: null, added: 0, started_at: null, last_run_at: null, note: null }) as CycleRow;
}

export async function setCycleEnabled(on: boolean) {
  await db().from('x_cycle').update({ enabled: on, updated_at: iso() }).eq('id', 1);
}

/** Starts a cycle. `startup` makes the bigger first batch; otherwise the weekly size. False when one is running. */
export async function startCycle(startup: boolean): Promise<boolean> {
  const row = await cycleRow();
  if (row.phase === 'running') return false;
  const { error } = await db().from('x_cycle').update({
    phase: 'running', target: startup ? START_PER_NICHE : WEEKLY_PER_NICHE, todo: [NICHE], examples: null, added: 0,
    started_at: iso(), note: null, updated_at: iso(),
  }).eq('id', 1);
  if (error) throw new Error(error.message);
  await say(`started (about ${(startup ? START_PER_NICHE : WEEKLY_PER_NICHE) * 2} new queries).`);
  return true;
}

/** Every query already stored, retired and dormant ones included, as comparison keys. Read in pages of 1,000. */
async function storedKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from('sources').select('url').eq('platform', 'x').in('kind', ['query', 'query_old']).range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) keys.add(queryKey(String(r.url).slice(PREFIX.length)));
    if ((data?.length ?? 0) < 1000) break;
  }
  return keys;
}

/** Research: real posts we already saved, plus a few Firecrawl searches. Web failures are not fatal. */
async function research(): Promise<{ saved: Record<string, string[]>; web: string[]; note: string }> {
  const saved: Record<string, string[]> = {};
  const { data } = await db().from('leads').select('niche, post_text').eq('intent_status', 'clear').order('scraped_at', { ascending: false }).limit(300);
  for (const r of (data ?? []) as { niche: string; post_text: string }[]) {
    const list = (saved[r.niche] ??= []);
    if (list.length < 5) list.push(r.post_text.replace(/\s+/g, ' ').slice(0, 180));
  }
  const web: string[] = [];
  let credits = 0;
  let note = '';
  if ((await creditsLeft('social')) < 20) note = ' Web searches skipped: today\'s X credits are low.';
  else {
    for (const q of WEB_SEARCHES) {
      try {
        const r = await searchWeb(q, 5);
        credits += r.credits;
        for (const h of r.hits) web.push(`${h.title} - ${h.description}`.replace(/\s+/g, ' ').slice(0, 200));
      } catch (e) {
        note = ` A web search failed (${e instanceof Error ? e.message : 'error'}).`;
        break;
      }
    }
  }
  return { saved, web: web.slice(0, 12), note: `Read ${Object.values(saved).flat().length} saved posts, ${web.length} web results, ${credits} credits.${note}` };
}

async function names(niche: string, status: string, n: number): Promise<string[]> {
  const q = db().from('sources').select('url').eq('platform', 'x').eq('kind', 'query').eq('niche', niche).eq('status', status).limit(n);
  const { data } = status === 'winner' ? await q.order('last_found_at', { ascending: false, nullsFirst: false }) : await q.order('last_checked_at', { ascending: false, nullsFirst: false });
  return (data ?? []).map((r) => String(r.url).slice(PREFIX.length));
}

/** One step: research first, then one generation. Safe to call from two places: stored queries are never duplicated. */
export async function cycleStep(): Promise<CycleStep> {
  const row = await cycleRow();
  const out = (state: CycleStep['state'], note: string, extra: Partial<CycleStep> = {}): CycleStep => ({ state, note, left: row.todo.length, added: row.added, wait: 0, ...extra });
  if (row.phase !== 'running') return out('idle', row.note ?? 'No cycle is running.');

  if (!row.examples) {
    const r = await research();
    await db().from('x_cycle').update({ examples: { saved: r.saved, web: r.web }, updated_at: iso() }).eq('id', 1);
    await say(r.note);
    return out('running', r.note);
  }

  const niche = row.todo[0];
  if (!niche) return finish(row);
  const [winners, retired, stored] = await Promise.all([names(NICHE, 'winner', 20), names(NICHE, 'retired', 20), storedKeys()]);
  const gen = await generateQueries({
    niche, want: row.target + MARGIN, winners, generalWinners: [], retired,
    saved: Object.values(row.examples.saved).flat().slice(0, 12), web: row.examples.web,
  });
  if (!gen.ok) {
    if (gen.status === 0) return stop(row, 'GROQ_API_KEY is not set in Vercel. The cycle was stopped; nothing was added.');
    if (gen.status === 429) return out('running', 'Groq limit reached, waiting.', { wait: Math.min(gen.retryAfter, 60) });
    await say(`Groq did not answer (${gen.status}); skipped.`);
    return advance(row, niche, 0, `Groq did not answer (${gen.status}), skipped.`);
  }
  const fresh = cleanCandidates(phraseToQueries(gen.queries), stored, row.target * 2);
  if (fresh.length) {
    const rows = fresh.map((q) => ({ url: `${PREFIX}${q}`, platform: 'x', kind: 'query', niche: NICHE, status: 'trial', tries: 0, generated_at: iso() }));
    const { error } = await db().from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }
  const note = `${gen.queries.length} phrases written, ${fresh.length} new queries kept after cleaning.`;
  await say(note);
  return advance(row, niche, fresh.length, note);
}

async function advance(row: CycleRow, niche: string, added: number, note: string): Promise<CycleStep> {
  const fresh = await cycleRow(); // read again: another caller may have moved on
  const todo = fresh.todo.filter((n) => n !== niche);
  const total = fresh.added + added;
  await db().from('x_cycle').update({ todo, added: total, note, updated_at: iso() }).eq('id', 1);
  if (todo.length === 0) return finish({ ...row, todo, added: total });
  return { state: 'running', note, left: todo.length, added: total, wait: 0 };
}

async function finish(row: CycleRow): Promise<CycleStep> {
  const note = `Done. Added ${row.added} new queries.`;
  await db().from('x_cycle').update({ phase: 'idle', todo: [], examples: null, last_run_at: iso(), note, updated_at: iso() }).eq('id', 1);
  await say(note);
  await logEvent('info', `Weekly X cycle finished: ${row.added} new queries.`);
  return { state: 'finished', note, left: 0, added: row.added, wait: 0 };
}

async function stop(row: CycleRow, note: string): Promise<CycleStep> {
  await db().from('x_cycle').update({ phase: 'idle', todo: [], examples: null, note, updated_at: iso() }).eq('id', 1);
  await say(note);
  return { state: 'idle', note, left: 0, added: row.added, wait: 0, error: note };
}

/** Heartbeat: start a cycle when the automatic switch is on and 7 days have passed; advance one that is running. */
export async function cycleTick(now = new Date()): Promise<void> {
  try {
    const row = await cycleRow();
    if (row.phase === 'idle' && row.enabled && cycleDue(row.last_run_at, now)) await startCycle(false);
    else if (row.phase !== 'running') return;
    await cycleStep();
  } catch (e) {
    console.error('weekly cycle tick failed', e instanceof Error ? e.message : e);
  }
}

/** Numbers for the settings panel: query counts by state and how the new queries are doing. */
export async function cycleStats() {
  const count = async (status: string, generated = false) => {
    let q = db().from('sources').select('id', { count: 'exact', head: true }).eq('platform', 'x').eq('kind', 'query').eq('status', status);
    if (generated) q = q.not('generated_at', 'is', null);
    return (await q).count ?? 0;
  };
  const [winners, trials, retired, legacy, gWin, gTrial, gRet] = await Promise.all([count('winner'), count('trial'), count('retired'), count('legacy'), count('winner', true), count('trial', true), count('retired', true)]);
  return { winners, trials, retired, legacy, generated: { winners: gWin, trials: gTrial, retired: gRet } };
}
