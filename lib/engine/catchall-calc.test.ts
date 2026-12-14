import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  queryFor, searchText, seedRows, nextOpeners, searchesAffordable, realUrl, platformOf, sortHit, isJunkAddress, oldestOpeners, ageHint, tooOld, perCredit,
  emptyTally, SEED_OPENERS, DAILY_PLATFORMS, RECENT_FILTER, RECENT_DAYS, SEARCH_WINDOW_HOURS, type OpenerRow,
} from './catchall-calc';

const NOW = new Date('2026-12-14T12:00:00Z');
const DAY = 86_400_000;

test('queryFor builds the strict "opener" "Port Harcourt" query and refuses openers that break the short-ask rules', () => {
  assert.equal(queryFor('who knows'), '"who knows" "Port Harcourt"');
  assert.equal(queryFor('where can I get'), '"where can I get" "Port Harcourt"');
  assert.equal(queryFor('I need a'), null); // an unfinished phrase (ends in "a")
  assert.equal(queryFor('Port Harcourt plumber'), null); // the code adds the city, the opener must not name a place
  assert.equal(queryFor('who knows a reliable plumber near me please'), null); // more than 4 words
});

test('searchText adds one -site: part for each platform that already has its own daily check', () => {
  assert.equal(searchText('"who knows" "Port Harcourt"'), '"who knows" "Port Harcourt" -site:facebook.com -site:x.com -site:nairaland.com');
  assert.equal(searchText('"who knows" "Port Harcourt"', []), '"who knows" "Port Harcourt"');
  assert.deepEqual(DAILY_PLATFORMS, ['facebook.com', 'x.com', 'nairaland.com']);
});

test('every starting opener passes the short-ask rules, and only the two proven ones start as winners', () => {
  for (const s of SEED_OPENERS) assert.notEqual(queryFor(s.phrase), null, s.phrase);
  const rows = seedRows('2026-12-14T00:00:00Z');
  assert.equal(rows.length, SEED_OPENERS.length);
  assert.deepEqual(rows.filter((r) => r.status === 'winner').map((r) => r.url), ['catchall:query:"who knows" "Port Harcourt"', 'catchall:query:"please recommend" "Port Harcourt"']);
  assert.ok(rows.every((r) => r.platform === 'catchall' && r.kind === 'query' && r.tries === 0));
});

test('nextOpeners gives winners first, a few new ones, never retired, legacy or recently checked ones', () => {
  const row = (url: string, status: OpenerRow['status'], lastCheckedAt: string | null, lastFoundAt: string | null = null): OpenerRow => ({ url, status, lastCheckedAt, lastFoundAt });
  const rows = [
    row('w2', 'winner', '2026-12-12T00:00:00Z', '2026-12-10T00:00:00Z'),
    row('w1', 'winner', '2026-12-12T00:00:00Z', '2026-12-13T00:00:00Z'),
    row('w3', 'winner', '2026-12-14T08:00:00Z', '2026-12-14T00:00:00Z'), // checked after the cutoff: not due
    row('t2', 'trial', '2026-12-12T00:00:00Z'),
    row('t1', 'trial', null),
    row('r', 'retired', null),
    row('l', 'legacy', null),
  ];
  const cutoff = '2026-12-14T00:00:00Z';
  assert.deepEqual(nextOpeners(rows, 3, cutoff).map((r) => r.url), ['w1', 'w2', 't1']);
  assert.deepEqual(nextOpeners(rows, 4, cutoff).map((r) => r.url), ['w1', 'w2', 't1', 't2']);
  assert.deepEqual(nextOpeners(rows, 1, cutoff).map((r) => r.url), ['w1']);
  assert.deepEqual(nextOpeners([], 3, cutoff), []);
});

test('searchesAffordable follows the credits and never goes over the per-run maximum', () => {
  assert.equal(searchesAffordable(25), 10);
  assert.equal(searchesAffordable(7), 3);
  assert.equal(searchesAffordable(1), 0);
  assert.equal(searchesAffordable(Number.NaN), 0);
  assert.equal(searchesAffordable(25, 2, 5), 5);
});

test('realUrl opens google.com/goto links and platformOf names the real platform', () => {
  const wrapped = 'https://www.google.com/goto?url=https%3A%2F%2Fwww.instagram.com%2Fp%2Fabc%2F';
  assert.equal(realUrl(wrapped), 'https://www.instagram.com/p/abc/');
  assert.equal(realUrl('https://www.tiktok.com/@a/video/1'), 'https://www.tiktok.com/@a/video/1');
  assert.equal(platformOf(wrapped), 'instagram');
  assert.equal(platformOf('https://www.tiktok.com/@a/video/1'), 'tiktok');
  assert.equal(platformOf('https://x.com/foo/status/1'), 'x');
  assert.equal(platformOf('https://www.threads.net/@a/post/1'), 'threads');
  assert.equal(platformOf('https://www.linkedin.com/posts/a'), 'linkedin');
  assert.equal(platformOf('https://www.jiji.ng/a'), 'jiji.ng');
  assert.equal(platformOf('not a web address'), 'web');
});

test('sortHit: real asks go on, noise is counted, an ask mixed with seller words is flagged', () => {
  const ask = sortHit('https://www.instagram.com/p/1/', 'Please recommend a tailor for me I need this urgently');
  assert.deepEqual(ask, { bucket: 'ask', why: 'has request wording', seller: false });
  assert.equal(sortHit('https://x.com/a/status/1', 'Anyone know a good plumber around Rumuola?').bucket, 'ask');
  assert.equal(sortHit('https://x.com/a/status/1', 'I need a driver in Port Harcourt').bucket, 'ask'); // a person hiring is a real request
  assert.equal(sortHit('https://www.instagram.com/p/2/', 'Looking for a plumber in Port Harcourt, DM us to order').seller, true);
  assert.equal(sortHit('https://www.tiktok.com/discover/tailor-port-harcourt', 'who knows a tailor').why, 'topic page or hidden redirect, not a post');
  assert.equal(sortHit('https://a.com/1', 'Registered nurse seeking job in Port Harcourt').why, 'job advert or job seeker');
  assert.equal(sortHit('https://a.com/2', 'We are hiring a driver in Port Harcourt').bucket, 'noise');
  assert.equal(sortHit('https://a.com/3', 'Cheap gele for sale in Port Harcourt').why, 'no request wording');
  assert.equal(sortHit('https://a.com/4', 'Cheap flights from Port Harcourt to Lagos').why, 'not a request (news, travel, events or similar)');
});

test('ageHint reads relative ages, short ages, ISO dates and month names, and says nothing when there is no date', () => {
  assert.equal(ageHint('3 days ago: please recommend', NOW)?.at, NOW.getTime() - 3 * DAY);
  assert.equal(ageHint('2y \u00b7 Registered nurse seeking job', NOW)?.at, NOW.getTime() - 2 * 365 * DAY);
  assert.equal(ageHint('5h \u00b7 who knows a tailor', NOW)?.at, NOW.getTime() - 5 * 3_600_000);
  assert.equal(ageHint('Posted 2026-12-13 by someone', NOW)?.at, Date.UTC(2026, 11, 13, 12));
  assert.equal(ageHint('Posted Dec 13, 2026', NOW)?.at, Date.UTC(2026, 11, 13, 12));
  assert.equal(ageHint('on 3 November 2026 I asked', NOW)?.at, Date.UTC(2026, 10, 3, 12));
  assert.equal(ageHint('Nov 3 - tailor wanted', NOW)?.at, Date.UTC(2026, 10, 3, 12)); // no year: this year
  assert.equal(ageHint('Dec 20 - tailor wanted', NOW)?.at, Date.UTC(2025, 11, 20, 12)); // would be in the future, so last year
  assert.equal(ageHint('please recommend a good tailor in Port Harcourt', NOW), null);
});

test('the search looks at the last 3 days and keeps a post for 72 hours (owner decision 2026-12-14)', () => {
  assert.equal(RECENT_FILTER, 'qdr:d3');
  assert.equal(RECENT_DAYS, 3);
  assert.equal(SEARCH_WINDOW_HOURS, 72);
});

test('tooOld allows the 3 day window plus one day of grace', () => {
  assert.equal(tooOld(NOW.getTime() - 1 * DAY, NOW), false);
  assert.equal(tooOld(NOW.getTime() - 4 * DAY, NOW), false);
  assert.equal(tooOld(NOW.getTime() - 5 * DAY, NOW), true);
  assert.equal(tooOld(NOW.getTime() - 2 * 365 * DAY, NOW), true);
});

test('perCredit and emptyTally', () => {
  assert.equal(perCredit(3, 12), 0.25);
  assert.equal(perCredit(2, 3), 0.667);
  assert.equal(perCredit(1, 0), 0);
  assert.deepEqual(emptyTally(), { searched: 0, credits: 0, results: 0, fresh: 0, match: 0, unclear: 0, noise: 0, old: 0, repeats: 0 });
});

test('isJunkAddress: only topic pages and hidden Google redirects, never a real post', () => {
  assert.equal(isJunkAddress('https://www.google.com/goto?url=CAESxwEBxCJF16VH1g9bCJJPwFY3'), true); // opaque token: real page hidden
  assert.equal(isJunkAddress('https://www.instagram.com/popular/long-wavy-protective-hairstyles/'), true);
  assert.equal(isJunkAddress('https://www.instagram.com/explore/tags/tailor/'), true);
  assert.equal(isJunkAddress('https://www.tiktok.com/discover/tailor'), true);
  assert.equal(isJunkAddress('https://www.google.com/goto?url=https%3A%2F%2Fx.com%2Fa%2Fstatus%2F1'), false); // readable: becomes the real post
  assert.equal(isJunkAddress('https://www.instagram.com/p/Dg7gwqzjYdk/'), false);
  assert.equal(isJunkAddress('https://www.instagram.com/reel/Dg2v4ELCk9d/'), false); // reels are left for the owner
  assert.equal(isJunkAddress('https://www.threads.com/@someone/post/Dg2JxrGF8PN/'), false);
  assert.equal(isJunkAddress('https://www.tiktok.com/@someone/video/7718531613381889288'), false);
  assert.equal(sortHit('https://www.google.com/goto?url=CAESxw', 'I need a tailor in Port Harcourt').bucket, 'noise');
});

test('oldestOpeners: the longest-ago phrases first, never a retired one', () => {
  const r = (url: string, status: OpenerRow['status'], lastCheckedAt: string | null): OpenerRow => ({ url, status, lastCheckedAt, lastFoundAt: null });
  const rows = [r('a', 'winner', '2026-12-14T20:59:00Z'), r('b', 'trial', '2026-12-14T20:54:00Z'), r('c', 'trial', null), r('d', 'retired' as OpenerRow['status'], null)];
  assert.deepEqual(oldestOpeners(rows, 2).map((x) => x.url), ['c', 'b']);
  assert.equal(oldestOpeners(rows, 0).length, 0);
});
