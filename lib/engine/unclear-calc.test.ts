import test from 'node:test';
import assert from 'node:assert/strict';
import { whysOf, sourceOf, hasContact, rank, arrange, facets, narrowFacets, topKeys, type UnclearRow } from './unclear-calc';

const now = new Date('2026-12-13T12:00:00Z');
const row = (o: Partial<UnclearRow>): UnclearRow => ({
  id: 'a', source: 'x.com', source_url: 'https://x.com/a/status/1', post_text: 'Looking for a flat', city: 'Port Harcourt', niche: 'Real estate',
  intent_reason: 'Kept for you to check: older than 24 hours', posted_at: '2026-12-13T08:00:00Z', contact: 'https://x.com/a', ...o,
});

test('reasons are grouped, a post can be in several groups', () => {
  assert.deepEqual(whysOf('Kept for you to check: too weak or too old, job post, no contact on the page'), ['Job post', 'No contact', 'Too old or weak']);
  assert.deepEqual(whysOf('Kept for you to check: earlier rejected as "no clear request"'), ['No clear request']);
  assert.deepEqual(whysOf('AI: seeking recommendation only'), ['No clear request', 'AI unsure']);
  assert.deepEqual(whysOf('No clear sign they want to buy, hire or rent'), ['No buy sign']);
  assert.deepEqual(whysOf(null), ['Other']);
});

test('job seekers and job requests count as job posts', () => {
  assert.deepEqual(whysOf('Job seeker'), ['Job post']);
  assert.deepEqual(whysOf('Job or work seeker'), ['Job post']);
  assert.deepEqual(whysOf('AI: Job request, not a paying lead'), ['Job post', 'AI unsure']);
});

test('source groups and contact check', () => {
  assert.equal(sourceOf('marketsquare.africa (from X)'), 'Market Square');
  assert.equal(sourceOf('x.com'), 'X');
  assert.equal(sourceOf('X (public post)'), 'X');
  assert.equal(sourceOf('instagram.com'), 'Instagram');
  assert.equal(sourceOf('tiktok.com'), 'TikTok');
  assert.equal(sourceOf('example.org'), 'Other');
  assert.equal(hasContact({ contact: 'https://marketsquare.africa/requests/x-1/abc' }), false);
  assert.equal(hasContact({ contact: '08031234567' }), true);
});

test('best first: Port Harcourt with a contact and fresh beats an old job post elsewhere', () => {
  const good = row({ id: 'good' });
  const bad = row({ id: 'bad', city: 'Lagos', contact: 'https://marketsquare.africa/requests/x-1/a', intent_reason: 'job post', posted_at: '2026-11-20T08:00:00Z' });
  assert.ok(rank(good, now) > rank(bad, now));
  assert.deepEqual(arrange([bad, good], {}, now).map((r) => r.id), ['good', 'bad']);
});

test('filters narrow the list and counts cover all posts', () => {
  const rows = [row({ id: '1' }), row({ id: '2', source: 'marketsquare.africa', city: 'Lagos' }), row({ id: '3', posted_at: '2026-12-01T00:00:00Z' })];
  assert.deepEqual(arrange(rows, { source: 'X', age: '1' }, now).map((r) => r.id), ['1']);
  assert.deepEqual(arrange(rows, { city: 'Lagos' }, now).map((r) => r.id), ['2']);
  const f = facets(rows, now);
  assert.equal(f.source.X, 2);
  assert.equal(f.city['Port Harcourt'], 2);
  assert.equal(f.age['1'], 2);
  assert.deepEqual(topKeys(f.city, 'Port Harcourt'), ['Port Harcourt', 'Lagos']);
});

test('menu counts narrow by the other filters but not by their own', () => {
  const rows = [
    row({ id: '1' }),
    row({ id: '2', city: 'Lagos' }),
    row({ id: '3', source: 'marketsquare.africa', city: 'Lagos' }),
    row({ id: '4', source: 'marketsquare.africa', city: 'Abuja', posted_at: '2026-12-01T00:00:00Z' }),
  ];
  const n = narrowFacets(rows, { source: 'X' }, now);
  assert.equal(n.source.X, 2);
  assert.equal(n.source['Market Square'], 2);
  assert.equal(n.city['Port Harcourt'], 1);
  assert.equal(n.city.Lagos, 1);
  assert.equal(n.city.Abuja, undefined);
  assert.equal(n.age['1'], 2);
  assert.equal(narrowFacets(rows, {}, now).city.Lagos, 2);
  assert.equal(narrowFacets(rows, { city: 'Lagos', age: '1' }, now).source['Market Square'], 1);
});
