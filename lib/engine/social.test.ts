import test from 'node:test';
import assert from 'node:assert/strict';
import { parseXPost } from './social';
import { buildLead } from './lead';
import { findPosts } from './firecrawl';

const NOW = new Date('2026-12-11T12:00:00Z');
// Real post returned by x-com posts/search on 2026-12-11 (text shortened only by line breaks).
const REAL = {
  id: '2130288778732294373',
  username: 'groundnut_ninja',
  url: 'https://x.com/groundnut_ninja/status/2130288778732294373',
  text: "Port Harcourt Realtors, please I'm urgently looking for a 1 bedroom apartment or a big studio apartment to rent for 3 months, preferably around Woji/Odili road.\n\nPlease reach out.",
  created_at: '2026-12-08T13:09:58.000Z',
};

test('real X post becomes a hot Real estate lead with a profile contact', () => {
  const r = parseXPost(REAL, NOW);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.lead.contact, 'https://x.com/groundnut_ninja');
  const row = buildLead(r.lead, NOW);
  assert.ok(row);
  assert.equal(row?.source, 'x.com');
  assert.equal(row?.poster, '@groundnut_ninja');
  assert.equal(row?.niche, 'Real estate');
  assert.equal(row?.temperature, 'hot');
});

test('rejects agent promo, reposts, jobs, other cities, old and unclear posts', () => {
  const t = (text: string, created_at = '2026-12-09T10:00:00Z') => parseXPost({ ...REAL, text, created_at }, NOW);
  assert.deepEqual(t('My client needs a 2 bedroom in Port Harcourt, call me'), { ok: false, reason: 'agent, brand or advert' });
  assert.deepEqual(t('RT @someone: I need a plumber in Port Harcourt'), { ok: false, reason: 'repost' });
  assert.deepEqual(t('We are hiring a driver in Port Harcourt, apply now'), { ok: false, reason: 'job post' });
  assert.deepEqual(t('Please I need a plumber in Lagos urgently'), { ok: false, reason: 'not Port Harcourt' });
  assert.deepEqual(t('I need a plumber in Port Harcourt', '2026-10-01T10:00:00Z'), { ok: false, reason: 'older than 28 days' });
  assert.deepEqual(t('Port Harcourt traffic is crazy today'), { ok: false, reason: 'no clear request' });
});

// Feature 071: on 2026-12-12 a real request ("...best places to get your hair braided in Port-harcourt?") was rejected as
// "not Port Harcourt" because the city check did not accept the hyphen. It is fixed; this keeps it fixed. It only checks that the
// city is recognised (the other rules, such as intent, are covered by their own tests).
test('every common spelling of Port Harcourt is recognised as the city', () => {
  const spellings = ['Port Harcourt', 'Port-Harcourt', 'Port-harcourt', 'port harcourt', 'PORT HARCOURT', 'Portharcourt', 'Port  Harcourt'];
  for (const city of spellings) {
    const r = parseXPost({ ...REAL, text: `Please I need a good hair braider in ${city}`, created_at: '2026-12-10T10:00:00Z' }, NOW);
    assert.notDeepEqual(r, { ok: false, reason: 'not Port Harcourt' }, `"${city}" was not recognised as Port Harcourt`);
  }
});

test('findPosts reads single and batch response shapes', () => {
  assert.equal(findPosts({ data: { data: [REAL] } }).length, 1);
  assert.equal(findPosts({ data: [REAL] }).length, 1);
  assert.equal(findPosts({ results: [{ data: { data: [REAL] } }] }).length, 1);
  assert.equal(findPosts({ data: { data: [{ url: 'x' }] } }).length, 0);
  assert.equal(findPosts(null).length, 0);
});

// Feature 133: a post that names no city. Only the agent runner passes allowNoCity; every other caller keeps the old rule.
// The no-city text below is the REAL post above with its place words taken out (invented wording, no names).
const NO_CITY = 'Realtors, please I am urgently looking for a 1 bedroom apartment or a big studio apartment to rent for 3 months. Please reach out.';
const fresh = '2026-12-10T10:00:00Z';

test('133: anyCity alone still rejects a post that names no city (other callers unchanged)', () => {
  const r = parseXPost({ ...REAL, text: NO_CITY, created_at: fresh }, NOW, { anyCity: true });
  assert.deepEqual(r, { ok: false, reason: 'not Port Harcourt' });
});

test('133: allowNoCity keeps a real request that names no city, with the city Unknown and never Port Harcourt', () => {
  const r = parseXPost({ ...REAL, text: NO_CITY, created_at: fresh }, NOW, { anyCity: true, allowNoCity: true });
  // If this one fails, look at detectAction and judgeIntent first (they decide "a real request"), not at the no-city change.
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.lead.cityUnknown, true);
  assert.equal(r.lead.city, 'Unknown');
  assert.notEqual(r.lead.city, 'Port Harcourt');
});

test('133: allowNoCity does not weaken the other rules', () => {
  const t = (text: string, created_at = fresh) => parseXPost({ ...REAL, text, created_at }, NOW, { anyCity: true, allowNoCity: true });
  assert.deepEqual(t('My client needs a phone vendor, call me'), { ok: false, reason: 'agent, brand or advert' });
  assert.deepEqual(t('RT @someone: I need a phone vendor'), { ok: false, reason: 'repost' });
  assert.deepEqual(t('We are hiring a driver, apply now'), { ok: false, reason: 'job post' });
  assert.deepEqual(t('Please I need a plumber urgently', '2026-10-01T10:00:00Z'), { ok: false, reason: 'older than 28 days' });
});

test('133: allowNoCity leaves a post that names a city alone', () => {
  const r = parseXPost({ ...REAL, text: 'Please I need a plumber in Lagos urgently', created_at: fresh }, NOW, { anyCity: true, allowNoCity: true });
  if (r.ok) {
    assert.equal(r.lead.city, 'Lagos');
    assert.ok(!r.lead.cityUnknown);
  } else {
    assert.notEqual(r.reason, 'not Port Harcourt');
  }
});
