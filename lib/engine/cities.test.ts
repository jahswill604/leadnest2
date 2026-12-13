import test from 'node:test';
import assert from 'node:assert/strict';
import { detectCity, namedCities } from './cities';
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

// Feature 079a
test('namedCities lists every city a post names, Port Harcourt first', () => {
  assert.deepEqual(namedCities('I need a plumber in Port Harcourt'), ['Port Harcourt']);
  assert.deepEqual(namedCities('I need a plumber in Lagos'), ['Lagos']);
  assert.deepEqual(namedCities('Moving from Lagos to Port Harcourt, need a mover'), ['Port Harcourt', 'Lagos']);
  assert.deepEqual(namedCities('I need a bus from Lagos to Abuja'), ['Lagos', 'Abuja']);
  assert.deepEqual(namedCities('Who sells a good fan?'), []);
});

test('namedCities does not count "PH" in a Philippines post as Port Harcourt', () => {
  assert.deepEqual(namedCities('WTS iPhone 13 PH ₱15000 lf buyer'), []);
});

test('anyCity accepts a post for any known city and takes the first city it names', () => {
  const t = (text: string) => parseXPost({ ...POST, text }, NOW, { anyCity: true });
  const lagos = t('Please I need a plumber in Lagos urgently');
  assert.ok(lagos.ok);
  if (lagos.ok) assert.equal(lagos.lead.city, 'Lagos');
  const ph = t('Please I need a plumber in Port Harcourt urgently');
  assert.ok(ph.ok);
  if (ph.ok) assert.equal(ph.lead.city, 'Port Harcourt');
  const both = t('Please I need a plumber in Lagos or Port Harcourt urgently');
  assert.ok(both.ok);
  if (both.ok) assert.equal(both.lead.city, 'Port Harcourt'); // provisional; the AI settles it later
});

test('anyCity still rejects a post that names no city, and the other rules still apply', () => {
  const t = (text: string) => parseXPost({ ...POST, text }, NOW, { anyCity: true });
  assert.deepEqual(t('Please I need a plumber urgently'), { ok: false, reason: 'not Port Harcourt' });
  assert.deepEqual(t('We are hiring a driver in Lagos, apply now'), { ok: false, reason: 'job post' });
  assert.deepEqual(t('RT @someone: I need a plumber in Lagos'), { ok: false, reason: 'repost' });
});
