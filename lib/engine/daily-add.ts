// Feature 076 part 2: once a day, add 5 new searches in the winners' shape (one ask phrase plus one place, both quoted).
// Phrases: the winning phrases and a base list, plus new ones the AI writes in the same style (when GROQ_API_KEY is set).
// Places: all 36 states and the FCT, one state per search, rotating day by day.
// New rows are 'proposed' while the owner reviews them by hand (engine_control.new_searches_auto = false),
// or 'trial' (they run) when the switch is on. Nothing is deleted here; blacklisted searches are never added again.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { generateQueries } from './ai-queries';
import { logActivity } from './activity';
import { DAILY_ENABLED } from './switches';
import { BASE_PHRASES, DAILY_COUNT, batchDue, buildUrl, cleanPhrase, dayNumber, keyFromUrl, phraseFromUrl, pickNew } from './daily-add-calc';

const db = () => createAdminSupabase();
const NICHE = 'Ask phrases';
const say = (m: string) => logActivity('research', `Daily add: ${m}`);

async function storedKeys(): Promise<{ keys: Set<string>; winnerPhrases: string[]; blacklistedPhrases: string[]; winnerUrls: string[] }> {
  const keys = new Set<string>();
  const winnerPhrases: string[] = [];
  const blacklistedPhrases: string[] = [];
  const winnerUrls: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from('sources').select('url, status').eq('kind', 'query').range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) {
      const url = String(r.url);
      keys.add(keyFromUrl(url));
      const p = phraseFromUrl(url);
      if (!p) continue;
      if (r.status === 'winner') {
        winnerPhrases.push(p);
        winnerUrls.push(url.replace(/^[a-z-]+:query:/, ''));
      } else if (r.status === 'blacklisted') blacklistedPhrases.push(p);
    }
    if ((data?.length ?? 0) < 1000) break;
  }
  return { keys, winnerPhrases, blacklistedPhrases, winnerUrls };
}

/** Returns how many searches were added (0 when it is not time yet or the switch is off). Never throws. */
export async function dailyAdd(now = new Date()): Promise<number> {
  try {
    if (!DAILY_ENABLED) return 0;
    const last = await db().from('sources').select('generated_at').eq('origin', 'daily').order('generated_at', { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
    if (!batchDue(last.data?.generated_at ?? null, now)) return 0;

    const [{ keys, winnerPhrases, blacklistedPhrases, winnerUrls }, ctl] = await Promise.all([
      storedKeys(),
      db().from('engine_control').select('new_searches_auto').eq('id', 1).single(),
    ]);

    // New phrases from the AI, in the style of the winners. If it fails the base list still gives phrases.
    let aiPhrases: string[] = [];
    if (process.env.GROQ_API_KEY) {
      const gen = await generateQueries({ niche: NICHE, want: 10, winners: winnerUrls.slice(0, 25), generalWinners: [], retired: [...new Set(blacklistedPhrases)].slice(0, 25), saved: [], web: [] });
      if (gen.ok) aiPhrases = gen.queries.map((q) => cleanPhrase(q)).filter((p): p is string => !!p);
      else await say(`the AI did not answer (${gen.status}); using the winning and base phrases.`);
    }
    const phrases = [...new Set([...aiPhrases, ...winnerPhrases, ...BASE_PHRASES])];
    const picked = pickNew(phrases, keys, dayNumber(now), DAILY_COUNT);
    if (!picked.length) {
      await say('every phrase and place pair is stored already; nothing to add.');
      return 0;
    }
    const auto = ctl.data?.new_searches_auto === true;
    const at = now.toISOString();
    const rows = picked.map((p) => ({
      url: buildUrl(p.phrase, p.place),
      platform: 'x',
      kind: 'query',
      niche: NICHE,
      status: auto ? 'trial' : 'proposed',
      tries: 0,
      origin: 'daily',
      phrase: p.phrase,
      place: p.place,
      generated_at: at,
      proposed_at: auto ? null : at,
    }));
    const { error } = await db().from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    await say(`${rows.length} new searches added as ${auto ? 'trial (they run)' : 'proposed (waiting for your review)'}: ${picked.map((p) => `"${p.phrase}" "${p.place}"`).join(', ')}.`);
    return rows.length;
  } catch (e) {
    console.error('daily add failed', e instanceof Error ? e.message : e);
    return 0;
  }
}
