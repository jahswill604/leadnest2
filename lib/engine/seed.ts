import type { createAdminSupabase } from '@/lib/supabase/admin';
import { xQueries } from './queries';

type Db = ReturnType<typeof createAdminSupabase>;
export const SEED_PER_SLICE = 1000; // queries added to `sources` per slice, so a slice never writes tens of thousands of rows
// Feature 053: new cursor for the new query list (the old list used 'x:seed:cursor'). Set it to 0 to reseed; existing rows are kept.
export const SEED_KEY = 'x:seed2:cursor';

/** Adds the next batch of planned queries to `sources`. Rows that exist keep their counts. */
export async function seedMoreQueries(db: Db): Promise<void> {
  const plan = xQueries();
  const { data: cur } = await db.from('sources').select('leads_found').eq('url', SEED_KEY).maybeSingle();
  const pos = Number(cur?.leads_found ?? 0);
  if (pos >= plan.length) return;
  const chunk = plan.slice(pos, pos + SEED_PER_SLICE);
  const rows = chunk.map((q) => ({ url: `x:query:${q.query}`, platform: 'x', kind: 'query', niche: q.niche }));
  const { error } = await db.from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true });
  if (error) throw error;
  const next = { url: SEED_KEY, platform: 'x', kind: 'cursor', niche: 'none', leads_found: pos + chunk.length };
  const { error: e2 } = await db.from('sources').upsert(next, { onConflict: 'url' });
  if (e2) throw e2;
}
