import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from './query-items';
import { plan, nicheQueries, PER_NICHE_CAP } from './query-gen';
import { PLACES } from './query-places';

const wc = (s: string) => s.trim().split(/\s+/).length;

for (const sk of ['social', 'web'] as const) {
  test(`${sk}: every niche has at least 10,000 short unique queries`, () => {
    const all = plan(sk);
    for (const niche of Object.keys(ITEMS)) {
      const qs = all.filter((q) => q.niche === niche);
      assert.ok(qs.length >= 10_000, `${niche} has ${qs.length}`);
      assert.ok(qs.length <= PER_NICHE_CAP);
    }
    assert.equal(new Set(all.map((q) => q.query.toLowerCase())).size, all.length);
    for (const q of all) assert.ok(wc(q.query) >= 3 && wc(q.query) <= 8, q.query);
  });
}

test('order is stable and the first queries are city wide', () => {
  const a = plan('social').slice(0, 5).map((q) => q.query);
  assert.deepEqual(a, plan('social').slice(0, 5).map((q) => q.query));
  assert.ok(a.every((q) => q.includes('Port Harcourt')));
});

test('a new place only needs an entry: its queries use its own areas', () => {
  const fake = { city: 'Enugu', state: 'Enugu', areas: ['Independence Layout', 'GRA', 'Trans Ekulu', 'Ogui', 'Abakpa', 'Uwani', 'Emene', 'Achara', 'Maryland', 'Coal Camp', 'New Haven', 'Ngwo'] };
  const qs = nicheQueries('Cars', 'social', fake, new Set());
  assert.ok(qs.length >= 10_000, String(qs.length));
  assert.ok(qs.every((q) => !q.includes('Port Harcourt')));
  assert.ok(qs.some((q) => q.includes('Trans Ekulu')));
});

test('same word never sits in two niches', () => {
  const seen = new Set<string>();
  for (const { words } of Object.values(ITEMS)) for (const w of words) { assert.ok(!seen.has(w.toLowerCase()), w); seen.add(w.toLowerCase()); }
  assert.ok(PLACES['Port Harcourt'].areas.length >= 40);
});
