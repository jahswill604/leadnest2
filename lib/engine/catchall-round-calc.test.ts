import test from 'node:test';
import assert from 'node:assert/strict';
import { newRound, parseRound, roundStale, afterSearch, endRound, needsTopUp, wordsOf, addLearned, DRY_LIMIT, MAX_TOPUPS_PER_ROUND, MAX_ROUND_HOURS, MAX_LEARNED } from './catchall-round-calc';

const now = new Date('2026-12-14T12:00:00Z');

test('a new round starts open and empty', () => {
  const r = newRound(now);
  assert.deepEqual(r, { startedAt: now.toISOString(), searched: 0, dry: 0, topUps: 0, over: false, why: null, learned: [] });
});

test('afterSearch counts dry searches in a row and ends the round at the limit', () => {
  let r = newRound(now);
  for (let i = 1; i < DRY_LIMIT; i++) { r = afterSearch(r, 0); assert.equal(r.over, false); assert.equal(r.dry, i); }
  r = afterSearch(r, 0);
  assert.equal(r.over, true);
  assert.equal(r.searched, DRY_LIMIT);
  assert.match(r.why ?? '', /nothing new/);
});

test('one new request clears the dry count', () => {
  let r = newRound(now);
  for (let i = 0; i < DRY_LIMIT - 1; i++) r = afterSearch(r, 0);
  r = afterSearch(r, 1);
  assert.equal(r.dry, 0);
  assert.equal(r.over, false);
  for (let i = 0; i < DRY_LIMIT - 1; i++) r = afterSearch(r, 0);
  assert.equal(r.over, false); // the count started again from zero
});

test('needsTopUp only when the round is open, phrases are low and Groq has asks left', () => {
  const r = newRound(now);
  assert.equal(needsTopUp(r, 0), true);
  assert.equal(needsTopUp(r, 4), false);
  assert.equal(needsTopUp(r, 2, 2), false);
  assert.equal(needsTopUp({ ...r, topUps: MAX_TOPUPS_PER_ROUND }, 0), false);
  assert.equal(needsTopUp(endRound(r, 'x'), 0), false);
});

test('parseRound reads a saved round and rejects junk', () => {
  const r = { ...newRound(now), searched: 3, dry: 2, topUps: 1, learned: ['a'.repeat(30)] };
  assert.deepEqual(parseRound(JSON.parse(JSON.stringify(r))), r);
  assert.equal(parseRound(null), null);
  assert.equal(parseRound([]), null);
  assert.equal(parseRound({ startedAt: 'not a date' }), null);
  assert.equal(parseRound({ startedAt: now.toISOString(), searched: -5, over: 'yes' })?.over, false);
  assert.equal(parseRound({ startedAt: now.toISOString(), searched: -5 })?.searched, 0);
});

test('a round open for too long is stale', () => {
  const r = newRound(now);
  assert.equal(roundStale(r, new Date(now.getTime() + (MAX_ROUND_HOURS - 1) * 3_600_000)), false);
  assert.equal(roundStale(r, new Date(now.getTime() + (MAX_ROUND_HOURS + 1) * 3_600_000)), true);
});

test('wordsOf removes links, handles and phone numbers and shortens', () => {
  const w = wordsOf('Please who knows a good plumber in PH? call 0803 123 4567 @someone https://x.com/a/status/1');
  assert.ok(!/http|@|0803/.test(w));
  assert.match(w, /who knows a good plumber/);
  assert.ok(wordsOf('x'.repeat(500)).length <= 120);
});

test('addLearned keeps the newest wordings, skips repeats and short ones', () => {
  let r = newRound(now);
  r = addLearned(r, ['Please who knows a good plumber in PH?', 'short', 'Please who knows a good plumber in PH?']);
  assert.equal(r.learned.length, 1);
  const many = Array.from({ length: 30 }, (_, i) => `I am looking for a thing number ${i} in Port Harcourt`);
  r = addLearned(r, many);
  assert.equal(r.learned.length, MAX_LEARNED);
  assert.ok(r.learned[MAX_LEARNED - 1]?.includes('number 29'));
});
