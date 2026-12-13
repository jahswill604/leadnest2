// Feature 061: automatic top-up. When fewer queries are due than a round needs, the AI writes more ask phrases from the winners
// (strict "phrase" "city" format, built by code) and they are added as trials, so the engine keeps trying until the day's credits are used.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { generateQueries } from './ai-queries';
import { cleanCandidates, phraseToQueries, queryKey } from './x-cycle-calc';
import { logActivity } from './activity';
import { AUTO_TOPUP } from './switches';

const db = () => createAdminSupabase();
const PREFIX = 'x:query:';
const NICHE = 'Ask phrases';
const WANT_PHRASES = 15;
const COOLDOWN_MS = 120_000; // at most one top-up every 2 minutes
const say = (m: string) => logActivity('x', `Top-up: ${m}`);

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

async function names(status: 'winner' | 'retired', n: number): Promise<string[]> {
  const q = db().from('sources').select('url').eq('platform', 'x').eq('kind', 'query').eq('niche', NICHE).eq('status', status).limit(n);
  const { data } = status === 'winner' ? await q.order('last_found_at', { ascending: false, nullsFirst: false }) : await q.order('last_checked_at', { ascending: false, nullsFirst: false });
  return (data ?? []).map((r) => String(r.url).slice(PREFIX.length));
}

/** Returns how many new queries were added. Never throws: a failed top-up just means the round runs with what is due. */
export async function topUpQueries(): Promise<number> {
  try {
    if (!AUTO_TOPUP) return 0; // feature 076: new searches come once a day, not during a round
    if (!process.env.GROQ_API_KEY) return 0;
    const since = new Date(Date.now() - COOLDOWN_MS).toISOString();
    const recent = await db().from('sources').select('id', { count: 'exact', head: true }).eq('platform', 'x').eq('kind', 'query').gt('generated_at', since);
    if ((recent.count ?? 0) > 0) return 0;
    const [winners, retired, stored] = await Promise.all([names('winner', 20), names('retired', 20), storedKeys()]);
    const gen = await generateQueries({ niche: NICHE, want: WANT_PHRASES, winners, generalWinners: [], retired, saved: [], web: [] });
    if (!gen.ok) {
      await say(`Groq did not answer (${gen.status}); no new queries this round.`);
      return 0;
    }
    const fresh = cleanCandidates(phraseToQueries(gen.queries), stored, WANT_PHRASES * 2);
    if (fresh.length === 0) {
      await say(`${gen.queries.length} phrases written, none new after cleaning.`);
      return 0;
    }
    const at = new Date().toISOString();
    const rows = fresh.map((q) => ({ url: `${PREFIX}${q}`, platform: 'x', kind: 'query', niche: NICHE, status: 'trial', tries: 0, generated_at: at }));
    const { error } = await db().from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    await say(`not enough queries were due, so ${fresh.length} new ones were written from the winners.`);
    return fresh.length;
  } catch (e) {
    console.error('top-up failed', e instanceof Error ? e.message : e);
    return 0;
  }
}
