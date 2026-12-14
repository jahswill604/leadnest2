import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchDailyCap, maxBank, dayKey, newBudget, rollBudget, planStep, afterStep, SEARCH_DAILY_CAP, PAUSE_MS } from './catchall-budget-calc';

const CAP = 170;
const NOW = new Date('2026-12-14T12:00:00Z');

test('searchDailyCap reads the environment and falls back to the default', () => {
  assert.equal(searchDailyCap('131'), 131);
  assert.equal(searchDailyCap(' 200.9 '), 200);
  assert.equal(searchDailyCap(undefined), SEARCH_DAILY_CAP);
  assert.equal(searchDailyCap(''), SEARCH_DAILY_CAP);
  assert.equal(searchDailyCap('0'), SEARCH_DAILY_CAP);
  assert.equal(searchDailyCap('-5'), SEARCH_DAILY_CAP);
  assert.equal(searchDailyCap('lots'), SEARCH_DAILY_CAP);
  assert.equal(maxBank(170), 510);
});

test('the day changes at midnight in Port Harcourt (UTC+1), not at UTC midnight', () => {
  assert.equal(dayKey(new Date('2026-12-14T22:59:00Z')), '2026-12-14');
  assert.equal(dayKey(new Date('2026-12-14T23:00:00Z')), '2026-12-15');
});

test('a new budget starts with one full cap and nothing spent', () => {
  assert.deepEqual(newBudget(NOW, CAP), { day: '2026-12-14', pot: 170, spentToday: 0, pausedUntil: null, why: null });
});

test('rollBudget does nothing on the same day', () => {
  const b = { ...newBudget(NOW, CAP), pot: 90, spentToday: 80 };
  assert.equal(rollBudget(b, new Date('2026-12-14T20:00:00Z'), CAP), b);
});

test('what is not spent today moves to tomorrow and the new cap is added on top', () => {
  const b = { ...newBudget(NOW, CAP), pot: 100, spentToday: 70 };
  const next = rollBudget(b, new Date('2026-12-15T09:00:00Z'), CAP);
  assert.equal(next.pot, 270);
  assert.equal(next.spentToday, 0);
  assert.equal(next.day, '2026-12-15');
});

test('several quiet days add one cap each, but the pot never goes over the ceiling', () => {
  const b = { ...newBudget(NOW, CAP), pot: 170 };
  assert.equal(rollBudget(b, new Date('2026-12-16T09:00:00Z'), CAP).pot, 510); // 170 + 2 x 170 = 510, exactly the ceiling
  assert.equal(rollBudget(b, new Date('2026-12-20T09:00:00Z'), CAP).pot, 510); // would be 850, held at the ceiling
});

test('a new day ends a rest', () => {
  const b = { ...newBudget(NOW, CAP), pausedUntil: '2026-12-14T16:00:00.000Z', why: 'x' };
  const next = rollBudget(b, new Date('2026-12-15T09:00:00Z'), CAP);
  assert.equal(next.pausedUntil, null);
  assert.equal(next.why, null);
});

test('planStep searches while there is pot and real credit, and stays under the per-run maximum', () => {
  const p = planStep(newBudget(NOW, CAP), NOW, 500);
  assert.equal(p.go, true);
  assert.equal(p.searches, 10);
  const small = planStep({ ...newBudget(NOW, CAP), pot: 7 }, NOW, 500);
  assert.equal(small.go && small.searches, 3);
  const realLow = planStep(newBudget(NOW, CAP), NOW, 5);
  assert.equal(realLow.go && realLow.searches, 2); // the real Firecrawl balance wins over the pot
});

test('planStep waits while resting, then goes again when the rest is over', () => {
  const rested = afterStep(newBudget(NOW, CAP), NOW, { credits: 6, newLeads: 0 });
  const during = planStep(rested, new Date(NOW.getTime() + PAUSE_MS - 1000), 500);
  assert.equal(during.go, false);
  assert.equal(during.go === false && during.resumeAt, rested.pausedUntil);
  const after = planStep(rested, new Date(NOW.getTime() + PAUSE_MS), 500);
  assert.equal(after.go, true);
});

test('planStep says so when the daily cap is used up, and when Firecrawl has nothing to spare', () => {
  const spent = planStep({ ...newBudget(NOW, CAP), pot: 1 }, NOW, 500);
  assert.equal(spent.go, false);
  assert.match(spent.why, /Daily cap used/);
  const dry = planStep(newBudget(NOW, CAP), NOW, 0);
  assert.equal(dry.go, false);
  assert.match(dry.why, /no credits to spare/);
});

test('afterStep takes the credits off the pot and rests 4 hours when nothing new was found', () => {
  const b = afterStep(newBudget(NOW, CAP), NOW, { credits: 20, newLeads: 0 });
  assert.equal(b.pot, 150);
  assert.equal(b.spentToday, 20);
  assert.equal(b.pausedUntil, new Date(NOW.getTime() + 4 * 3_600_000).toISOString());
});

test('afterStep keeps going (no rest) while new requests are still coming, and never lets the pot go below zero', () => {
  const b = afterStep({ ...newBudget(NOW, CAP), pot: 10 }, NOW, { credits: 20, newLeads: 3 });
  assert.equal(b.pot, 0);
  assert.equal(b.pausedUntil, null);
  assert.equal(b.why, null);
});
