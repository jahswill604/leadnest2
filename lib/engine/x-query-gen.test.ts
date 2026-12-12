import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from './query-items';
import { xPlan, ASKS, GENERAL_NICHE, X_CAP_PER_NICHE } from './x-query-gen';

const all = xPlan();

test('every X query is unique and each niche stays under the cap', () => {
  assert.equal(new Set(all.map((q) => q.query.toLowerCase())).size, all.length);
  for (const niche of Object.keys(ITEMS)) {
    const n = all.filter((q) => q.niche === niche).length;
    assert.ok(n > 0 && n <= X_CAP_PER_NICHE, `${niche} has ${n}`);
  }
});

test('tier 1 comes first: short ask phrase plus the city or state, nothing else', () => {
  const t1 = all.slice(0, ASKS.length * 3);
  assert.ok(t1.every((q) => q.niche === GENERAL_NICHE));
  for (const q of t1) assert.match(q.query, /^"[^"]+" "(Port Harcourt|Rivers State|Portharcourt)"$/, q.query);
});

test('tier 2 queries are natural language and name the city', () => {
  const t2 = all.filter((q) => q.niche !== GENERAL_NICHE);
  assert.ok(t2.length > 5000, `only ${t2.length}`);
  for (const q of t2.slice(0, 3000)) assert.ok(q.query.endsWith(' in Port Harcourt') && !q.query.includes('"'), q.query);
});

test('the general niche name sorts before every real niche', () => {
  for (const n of Object.keys(ITEMS)) assert.ok(GENERAL_NICHE < n, n);
});
