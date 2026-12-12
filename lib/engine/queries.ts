// Feature 053: X queries are quoted ask phrases (see x-query-gen.ts), 25,000 per niche. The old loose keyword queries found
// almost nothing, so they are no longer planned. Rows that already exist in `sources` and found leads keep running.
import { xPlan } from './x-query-gen';

export interface XQuery { niche: string; query: string }

let cached: XQuery[] | null = null;

/** Every query the X batch can run. Order is stable; `seed.ts` adds them to `sources` in this order and the sources table decides which run next. */
export function xQueries(): XQuery[] {
  if (!cached) cached = xPlan();
  return cached;
}
