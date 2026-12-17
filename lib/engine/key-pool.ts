import { createHash } from 'node:crypto';

// Pure key-pool logic (no database, no network) so it can be tested with `npm test`.
export type PoolKey = { key: string; fp: string; slot: number };

/** Accepts "a,b", "[a, b,]", quoted values, or one key per line. Order kept, duplicates dropped. */
export function parseKeys(raw: string | undefined): string[] {
  const out: string[] = [];
  for (const part of (raw ?? '').split(/[\s,;]+/)) {
    const k = part.replace(/^[[\]"'`]+|[[\]"'`]+$/g, '');
    if (k && !out.includes(k)) out.push(k);
  }
  return out;
}

/** FIRECRAWL_API_KEYS first, in the order written; then FIRECRAWL_API_KEYS_EXTRA (keys added on top, the first list is never edited); the older single FIRECRAWL_API_KEY is kept as the last fallback. Takes process.env or any plain object. */
export function buildPool(env: Record<string, string | undefined>): PoolKey[] {
  const keys = parseKeys(env.FIRECRAWL_API_KEYS);
  for (const raw of [env.FIRECRAWL_API_KEYS_EXTRA, env.FIRECRAWL_API_KEY]) {
    for (const k of parseKeys(raw)) if (!keys.includes(k)) keys.push(k);
  }
  return keys.map((key, slot) => ({ key, slot, fp: createHash('sha256').update(key).digest('hex').slice(0, 10) }));
}

/** Keys to try now: never spent, or spent longer ago than `retryAfterMs`. `spent` maps fp to the ISO time it hit its limit. */
export function usableKeys(pool: PoolKey[], spent: Map<string, string | null>, nowMs: number, retryAfterMs: number): PoolKey[] {
  return pool.filter((k) => {
    const t = spent.get(k.fp);
    return !t || new Date(t).getTime() < nowMs - retryAfterMs;
  });
}
