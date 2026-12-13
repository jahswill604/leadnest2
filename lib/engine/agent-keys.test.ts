import test from 'node:test';
import assert from 'node:assert/strict';
import { rankKeys } from './agent';

test('082i: rankKeys puts the key with the most credits first and never asks for more than the key holds', () => {
  const r = rankKeys([{ k: 'a', left: 46 }, { k: 'b', left: 900 }, { k: 'c', left: 300 }], 800);
  assert.deepEqual(r.map((x) => x.k), ['b', 'c']); // 'a' has 46, under the 50 minimum, so it is left out
  assert.equal(r[0].cap, 800);
  assert.equal(r[1].cap, 300);
});

test('082i: rankKeys keeps keys with an unreadable balance, after the known ones, at the full cap', () => {
  const r = rankKeys([{ k: 'x', left: null }, { k: 'y', left: 120 }], 800);
  assert.deepEqual(r.map((x) => x.k), ['y', 'x']);
  assert.equal(r[0].cap, 120);
  assert.equal(r[1].cap, 800);
});

test('082i: rankKeys gives nothing when every key is under the minimum', () => {
  assert.deepEqual(rankKeys([{ k: 'a', left: 46 }, { k: 'b', left: 10 }], 800), []);
  assert.deepEqual(rankKeys([], 800), []);
});
