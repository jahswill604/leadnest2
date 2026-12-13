import test from 'node:test';
import assert from 'node:assert/strict';
import { detectCity } from './cities';
import { parseXPost } from './social';

const NOW = new Date('2026-12-13T12:00:00Z');
const POST = {
  id: '1',
  username: 'someone',
  url: 'https://x.com/someone/status/1',
  text: '',
  created_at: '2026-12-13T09:00:00Z',
};

test('detectCity finds one other city and nothing else', () => {
  assert.equal(detectCity('Please I need a plumber in Lagos urgently'), 'Lagos');
  assert.equal(detectCity('Looking for a 2 bedroom apartment in Gwarinpa'), 'Abuja');
  assert.equal(detectCity('Who sells a good fan?'), null);
  assert.equal(detectCity('I need a bus from Lagos to Abuja'), null); // two cities: not clear which one
});

test('a post for another city is still rejected as not Port Harcourt by default, and passes when the city is known', () => {
  const text = 'Please I need a plumber in Lagos urgently';
  assert.deepEqual(parseXPost({ ...POST, text }, NOW), { ok: false, reason: 'not Port Harcourt' });
  const r = parseXPost({ ...POST, text }, NOW, { cityKnown: true, city: 'Lagos' });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.lead.city, 'Lagos');
  assert.equal(r.lead.location, 'Lagos');
});
