import test from 'node:test';
import assert from 'node:assert/strict';
import { nextStatus, trialSlots, cycleDue, cleanCandidates, parseGenerated, WEEK_MS } from './x-cycle-calc';

test('a trial that finds a lead becomes a winner; three empty tries retire it', () => {
  assert.deepEqual(nextStatus('trial', 0, 1), { status: 'winner', tries: 1 });
  assert.deepEqual(nextStatus('trial', 0, 0), { status: 'trial', tries: 1 });
  assert.deepEqual(nextStatus('trial', 1, 0), { status: 'trial', tries: 2 });
  assert.deepEqual(nextStatus('trial', 2, 0), { status: 'retired', tries: 3 });
  assert.deepEqual(nextStatus('trial', 2, 2), { status: 'winner', tries: 3 });
});

test('a winner stays a winner even after an empty search', () => {
  assert.equal(nextStatus('winner', 5, 0).status, 'winner');
});

test('search slots: about 20% trials, winners fill the rest, either side fills the other when short', () => {
  assert.equal(trialSlots(10, 50, 50), 2);
  assert.equal(trialSlots(8, 50, 50), 2);
  assert.equal(trialSlots(8, 50, 0), 0);
  assert.equal(trialSlots(8, 0, 50), 8);
  assert.equal(trialSlots(8, 3, 50), 5);
  assert.equal(trialSlots(8, 50, 1), 1);
});

test('the cycle is due once every 7 days', () => {
  const now = new Date('2026-12-20T00:00:00Z');
  assert.equal(cycleDue(null, now), true);
  assert.equal(cycleDue(new Date(now.getTime() - WEEK_MS + 1000).toISOString(), now), false);
  assert.equal(cycleDue(new Date(now.getTime() - WEEK_MS).toISOString(), now), true);
});

test('clean: drops stored and retired queries, repeats, queries without the place, and odd ones', () => {
  const stored = new Set(['"anyone know" "port harcourt"']);
  const out = cleanCandidates([
    '"Anyone  know" "Port Harcourt"',          // already stored (case and spaces ignored)
    '"abeg who get" "Port Harcourt"',          // new
    '"abeg who get" "port harcourt"',          // repeat of the line above
    '"abeg who get" Lagos',                    // no place
    'x',                                       // too short
    '"need plumber" "Port Harcourt" <script>', // odd characters
    'need a good tiler in Portharcourt',       // new, unquoted is fine
  ], stored, 10);
  assert.deepEqual(out, ['"abeg who get" "Port Harcourt"', 'need a good tiler in Portharcourt']);
});

test('clean: respects the limit', () => {
  const raw = Array.from({ length: 50 }, (_, i) => `need item${i} in Port Harcourt`);
  assert.equal(cleanCandidates(raw, new Set(), 20).length, 20);
});

test('parse: reads the answer, tolerates noise', () => {
  assert.deepEqual(parseGenerated('```json\n{"queries":["a b c d e f g h Port Harcourt", 5]}\n```'), ['a b c d e f g h Port Harcourt']);
  assert.deepEqual(parseGenerated('sorry'), []);
  assert.deepEqual(parseGenerated('{"queries": "no"}'), []);
  assert.deepEqual(parseGenerated(null), []);
});

import { findWebHits } from './firecrawl';
test('web search answers are read from data.web or from a plain data list', () => {
  const hit = { title: 'T', url: 'https://a.test', description: 'D' };
  assert.deepEqual(findWebHits({ data: { web: [hit, { title: 'no url' }] } }), [hit]);
  assert.deepEqual(findWebHits({ data: [hit] }), [hit]);
  assert.deepEqual(findWebHits({ nope: 1 }), []);
});
