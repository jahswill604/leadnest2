import type { createAdminSupabase } from '@/lib/supabase/admin';
import { xQueries } from './queries';

type Db = ReturnType<typeof createAdminSupabase>;
export const SEED_PER_SLICE = 1000; // rows written per database call, so one call never writes tens of thousands of rows
// Feature 056: the old loose-keyword queries were deleted. Only quoted ask-phrase queries exist now.
// Feature 056 (rebuild): the plan is now short ask phrase queries first, then natural language item queries. Seed all of it; the plan is the limit.
export const SEED_TARGET = 20_000; // above the plan size (about 7,900), so the whole plan is seeded
// Feature 053: new cursor for the new query list (the old list used 'x:seed:cursor'). Set it to 0 to reseed; existing rows are kept.
export const SEED_KEY = 'x:seed2:cursor';

/** Adds planned queries to `sources` until SEED_TARGET is reached. Rows that exist keep their counts. */
export async function seedMoreQueries(db: Db): Promise<void> {
  const plan = xQueries();
  const end = Math.min(SEED_TARGET, plan.length);
  const { data: cur } = await db.from('sources').select('leads_found').eq('url', SEED_KEY).maybeSingle();
  let pos = Number(cur?.leads_found ?? 0);
  if (pos >= end) return;
  while (pos < end) {
    const chunk = plan.slice(pos, Math.min(pos + SEED_PER_SLICE, end));
    const rows = chunk.map((q) => ({ url: `x:query:${q.query}`, platform: 'x', kind: 'query', niche: q.niche }));
    const { error } = await db.from('sources').upsert(rows, { onConflict: 'url', ignoreDuplicates: true });
    if (error) throw error;
    pos += chunk.length;
    const next = { url: SEED_KEY, platform: 'x', kind: 'cursor', niche: 'none', leads_found: pos };
    const { error: e2 } = await db.from('sources').upsert(next, { onConflict: 'url' });
    if (e2) throw e2;
  }
}
