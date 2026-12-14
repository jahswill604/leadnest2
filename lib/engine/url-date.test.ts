import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postedFromUrl } from './url-date';
import { bookStep } from './search-step';
import { newBudget } from './catchall-budget-calc';

const NOW = new Date('2026-12-14T12:00:00Z');
const AT = Date.UTC(2026, 11, 13, 10);
const day = (url: string) => postedFromUrl(url, NOW)?.toISOString().slice(0, 13);

test('the post date is read from TikTok, X, LinkedIn, Instagram and Threads addresses', () => {
  const tiktok = (BigInt(AT / 1000) << BigInt(32)).toString();
  const x = (BigInt(AT - 1288834974657) << BigInt(22)).toString();
  const li = (BigInt(AT) << BigInt(22)).toString();
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let n = BigInt(AT - 1314220021721) << BigInt(23);
  let code = '';
  while (n > BigInt(0)) { code = abc[Number(n % BigInt(64))] + code; n /= BigInt(64); }
  for (const u of [
    `https://www.tiktok.com/@a/video/${tiktok}`,
    `https://x.com/a/status/${x}`,
    `https://www.linkedin.com/posts/a_b-activity-${li}-abcd`,
    `https://www.instagram.com/p/${code}/`,
    `https://www.threads.net/@a/post/${code}`,
  ]) assert.equal(day(u), '2026-12-13T10', u);
});

test('an address with no date inside gives null', () => {
  for (const u of ['https://somesite.ng/post/1', 'https://www.instagram.com/someone/', 'https://x.com/a', 'not a url']) {
    assert.equal(postedFromUrl(u, NOW), null, u);
  }
});

test('the engine rests only after a whole round with nothing new', () => {
  const b = newBudget(NOW, 170);
  assert.equal(bookStep(b, NOW, { searched: 0, credits: 0, newLeads: 0, stillDue: 0 }), b);
  const mid = bookStep(b, NOW, { searched: 3, credits: 6, newLeads: 0, stillDue: 5 });
  assert.equal(mid.pausedUntil, null);
  assert.equal(mid.pot, 164);
  assert.notEqual(bookStep(b, NOW, { searched: 5, credits: 10, newLeads: 0, stillDue: 0 }).pausedUntil, null);
});
