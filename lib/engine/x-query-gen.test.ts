import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from './query-items';
import { xPlan, X_CAP_PER_NICHE } from './x-query-gen';

const all = xPlan();

test('every niche has 10,000 to 50,000 unique X queries', () => {
  for (const niche of Object.keys(ITEMS)) {
    const n = all.filter((q) => q.niche === niche).length;
    assert.ok(n >= 10_000 && n <= 50_000 && n <= X_CAP_PER_NICHE, `${niche} has ${n}`);
  }
  assert.equal(new Set(all.map((q) => q.query.toLowerCase())).size, all.length);
});

test('every query is a quoted ask phrase plus a quoted place', () => {
  for (const q of all.slice(0, 5000)) assert.match(q.query, /^"[^"]+" .+ "[^"]+"$/, q.query);
});

test('the first queries are city wide so they run first', () => {
  assert.ok(all.slice(0, 40).every((q) => q.query.endsWith('"Port Harcourt"')));
});
