// Feature 087. Groq writes new platform-neutral ask phrases for the ONE web search, from its own winners and retired phrases.
// New phrases are saved as trials in `sources` (platform 'catchall'); a trial that finds nothing in 3 searches is retired by the normal rules.
// Feature 089: inside a search round the runner calls this with `force` (no 3 hour wait, no waiting-trials limit; the round limits the asks instead)
// and `words` (how the results of this round word their requests), so Groq writes phrases in the same voice.
// Never throws: a failed top-up only means the step runs with the phrases it has.
import { createAdminSupabase } from '@/lib/supabase/admin';
import { generateQueries } from './ai-queries';
import { OPENER_PREFIX } from './catchall-calc';
import { lastGroqAt, newOpenerRows, phraseOf, topUpDue, TOPUP_WANT } from './catchall-gen-calc';
import { logActivity } from './activity';

const say = (m: string) => logActivity('research', `Search: ${m}`);
const GROQ_WAIT_MS = 12_000; // a search step lives about 30 seconds, so Groq gets a short wait

/** Returns how many new phrases were added. */
export async function topUpCatchall(now = new Date(), opts: { force?: boolean; words?: string[] } = {}): Promise<number> {
  try {
    if (!process.env.GROQ_API_KEY) {
      if (opts.force) await say('Groq cannot write new phrases: GROQ_API_KEY is not set on Vercel.');
      return 0;
    }
    const db = createAdminSupabase();
    const { data } = await db.from('sources').select('url, status, tries, generated_at, origin').eq('platform', 'catchall').eq('kind', 'query');
    const rows = data ?? [];
    const last = lastGroqAt(rows as { origin?: string | null; generated_at?: string | null }[]); // the starting phrases do not start the wait
    const waiting = rows.filter((r) => r.status === 'trial' && Number(r.tries ?? 0) === 0).length;
    if (!opts.force && !topUpDue(last, waiting, now)) return 0;

    const names = (status: string) => rows.filter((r) => r.status === status).map((r) => String(r.url));
    const winners = names('winner').map(phraseOf);
    const retired = names('retired').map(phraseOf);
    if (opts.force) await say('phrases are running low, asking Groq for more.');
    const gen = await generateQueries({ niche: 'Openers', want: TOPUP_WANT, winners, generalWinners: [], retired, saved: [], web: opts.words ?? [] }, GROQ_WAIT_MS);
    if (!gen.ok) { await say(`Groq did not answer (${gen.status}); no new phrases this time.`); return 0; }
    const fresh = newOpenerRows(gen.queries, rows.map((r) => String(r.url)), now.toISOString());
    if (fresh.length === 0) { await say(`Groq wrote ${gen.queries.length} phrases, none new after cleaning.`); return 0; }
    let { error } = await db.from('sources').upsert(fresh, { onConflict: 'url', ignoreDuplicates: true });
    if (error && /origin/i.test(error.message)) {
      ({ error } = await db.from('sources').upsert(fresh.map(({ origin: _o, ...r }) => r), { onConflict: 'url', ignoreDuplicates: true }));
    }
    if (error) throw new Error(error.message);
    await say(`Groq wrote ${fresh.length} new phrases from the winners: ${fresh.map((r) => phraseOf(r.url.slice(OPENER_PREFIX.length))).join(', ')}.`);
    return fresh.length;
  } catch (e) {
    console.error('search top-up failed', e instanceof Error ? e.message : e);
    return 0;
  }
}
