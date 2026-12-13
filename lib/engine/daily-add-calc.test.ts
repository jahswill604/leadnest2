import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_PHRASES, PLACES, batchDue, buildUrl, cleanPhrase, keyFromUrl, keyOf, phraseFromUrl, pickNew } from './daily-add-calc';

test('cleanPhrase keeps short plain ask phrases and drops the rest', () => {
  assert.equal(cleanPhrase('"I need"'), 'I need');
  assert.equal(cleanPhrase("I'm looking for"), "I'm looking for");
  assert.equal(cleanPhrase('looking for a'), null); // unfinished
  assert.equal(cleanPhrase('I really really need a plumber now'), null); // too long
  assert.equal(cleanPhrase('need a plumber in Port Harcourt'), null); // names a place
  assert.equal(cleanPhrase('need help in Lagos'), null);
  assert.equal(cleanPhrase('#need help'), null);
});

test('phraseFromUrl and keyFromUrl read the stored shape', () => {
  assert.equal(phraseFromUrl('x:query:"I need" "Port Harcourt"'), 'I need');
  assert.equal(phraseFromUrl('instagram:query:"need" "Port-Harcourt"'), 'need');
  assert.equal(phraseFromUrl('x:seed:cursor'), null);
  assert.equal(keyFromUrl('x:query:"I need" "Port Harcourt"'), keyOf('I need', 'Port Harcourt'));
  assert.equal(keyFromUrl('instagram:query:"I need" "Port Harcourt"'), keyOf('I need', 'Port Harcourt'));
});

test('pickNew gives 5 pairs from 5 different states', () => {
  const r = pickNew(BASE_PHRASES, new Set(), 100);
  assert.equal(r.length, 5);
  assert.equal(new Set(r.map((x) => x.state)).size, 5);
});

test('pickNew never repeats a stored pair, blacklisted ones included', () => {
  const stored = new Set<string>();
  for (const p of BASE_PHRASES) for (const pl of PLACES) for (const n of pl.names) stored.add(keyOf(p, n));
  assert.equal(pickNew(BASE_PHRASES, stored, 7).length, 0);
  const almost = new Set(stored);
  almost.delete(keyOf('I need', 'Rivers State'));
  const r = pickNew(['I need'], almost, 0);
  assert.deepEqual(r.map((x) => `${x.phrase}|${x.place}`), ['I need|Rivers State']);
});

test('pickNew moves through the states day by day', () => {
  const day0 = pickNew(BASE_PHRASES, new Set(), 0).map((x) => x.state);
  const day1 = pickNew(BASE_PHRASES, new Set(), 1).map((x) => x.state);
  assert.notDeepEqual(day0, day1);
  assert.equal(new Set([...day0, ...day1]).size, 10);
});

test('pickNew drops bad phrases', () => {
  assert.equal(pickNew(['a', 'looking for the', 'need a plumber in Lagos'], new Set(), 0).length, 0);
});

test('buildUrl has the winners shape', () => {
  assert.equal(buildUrl('I need', 'Lagos'), 'x:query:"I need" "Lagos"');
});

test('batchDue waits 20 hours', () => {
  const now = new Date('2026-12-14T12:00:00Z');
  assert.equal(batchDue(null, now), true);
  assert.equal(batchDue('2026-12-14T00:00:00Z', now), false);
  assert.equal(batchDue('2026-12-13T12:00:00Z', now), true);
});
