import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES, STATES, citiesFor, CITY_STATES } from './places';

test('Nigeria, 36 states plus FCT', () => {
  assert.deepEqual([...COUNTRIES], ['Nigeria']);
  assert.equal(STATES.length, 37);
  assert.ok(STATES.includes('Rivers') && STATES.includes('FCT'));
});

test('every state that has cities is a real state, and Rivers has Port Harcourt', () => {
  for (const s of CITY_STATES) assert.ok(STATES.includes(s), s);
  assert.ok(citiesFor('Rivers').includes('Port Harcourt'));
  assert.deepEqual(citiesFor('Bauchi'), []);
});
