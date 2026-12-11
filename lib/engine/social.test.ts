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

test('findPosts reads single and batch response shapes', () => {
  assert.equal(findPosts({ data: { data: [REAL] } }).length, 1);
  assert.equal(findPosts({ data: [REAL] }).length, 1);
  assert.equal(findPosts({ results: [{ data: { data: [REAL] } }] }).length, 1);
  assert.equal(findPosts({ data: { data: [{ url: 'x' }] } }).length, 0);
  assert.equal(findPosts(null).length, 0);
});
