import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseKeys, buildPool, usableKeys } from './key-pool';

test('parseKeys reads brackets, commas, trailing comma, quotes and new lines', () => {
  assert.deepEqual(parseKeys('[fc-a, fc-b, fc-c, ]'), ['fc-a', 'fc-b', 'fc-c']);
  assert.deepEqual(parseKeys('"fc-a",\n"fc-b"'), ['fc-a', 'fc-b']);
  assert.deepEqual(parseKeys(undefined), []);
  assert.deepEqual(parseKeys('fc-a,fc-a'), ['fc-a']);
});

test('pool keeps list order and puts the old single key last without duplicating it', () => {
  const p = buildPool({ FIRECRAWL_API_KEYS: 'fc-1,fc-2', FIRECRAWL_API_KEY: 'fc-old' });
  assert.deepEqual(p.map((k) => k.key), ['fc-1', 'fc-2', 'fc-old']);
  assert.deepEqual(p.map((k) => k.slot), [0, 1, 2]);
  const q = buildPool({ FIRECRAWL_API_KEYS: 'fc-1,fc-old', FIRECRAWL_API_KEY: 'fc-old' });
  assert.deepEqual(q.map((k) => k.key), ['fc-1', 'fc-old']);
  assert.deepEqual(buildPool({ FIRECRAWL_API_KEY: 'fc-old' }).map((k) => k.key), ['fc-old']);
});

test('extra keys are added after the main list and before the old single key, with no duplicates', () => {
  const p = buildPool({ FIRECRAWL_API_KEYS: 'fc-1,fc-2', FIRECRAWL_API_KEYS_EXTRA: 'fc-3,fc-2', FIRECRAWL_API_KEY: 'fc-old' });
  assert.deepEqual(p.map((k) => k.key), ['fc-1', 'fc-2', 'fc-3', 'fc-old']);
  assert.deepEqual(p.map((k) => k.slot), [0, 1, 2, 3]);
  assert.deepEqual(buildPool({ FIRECRAWL_API_KEYS_EXTRA: 'fc-3' }).map((k) => k.key), ['fc-3']);
  // without the extra variable nothing changes
  assert.deepEqual(buildPool({ FIRECRAWL_API_KEYS: 'fc-1' }).map((k) => k.key), ['fc-1']);
});

test('fingerprint never contains the key', () => {
  const [k] = buildPool({ FIRECRAWL_API_KEYS: 'fc-secret123' });
  assert.equal(k.fp.length, 10);
  assert.ok(!k.fp.includes('secret'));
});

test('spent keys are skipped for a day, then tried again', () => {
  const pool = buildPool({ FIRECRAWL_API_KEYS: 'fc-1,fc-2,fc-3' });
  const now = Date.parse('2026-12-12T12:00:00Z');
  const spent = new Map<string, string | null>([
    [pool[0].fp, '2026-12-12T10:00:00Z'], // 2 hours ago: skip
    [pool[1].fp, '2026-12-10T10:00:00Z'], // 2 days ago: try again
  ]);
  assert.deepEqual(usableKeys(pool, spent, now, 86_400_000).map((k) => k.key), ['fc-2', 'fc-3']);
});
