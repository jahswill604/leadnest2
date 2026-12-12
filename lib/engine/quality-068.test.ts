import test from 'node:test';
import assert from 'node:assert/strict';
import { instagramPosts, isEmptyAnswer } from './other-search';
import { parseOtherPost } from './other-parse';
import { judgeIntent } from './intent';
import { detectAction } from './score';
import { parseXPost } from './social';

const NOW = new Date('2026-12-12T12:00:00Z');
const REEL = {
  url: 'https://www.instagram.com/reel/AbC123/', caption: 'New wig bundles in Port Harcourt, delivery nationwide', owner: { username: 'wigshop' }, taken_at: '2026-12-11T10:00:00.000Z',
  comments: [
    { id: '111', text: 'How much is the 20 inch bundle? Do you deliver to Woji?', owner: { username: 'buyer1' }, created_at: '2026-12-12T08:00:00.000Z' },
    { id: '112', text: '😍😍😍', owner: { username: 'fan' }, created_at: '2026-12-12T08:01:00.000Z' },
    { id: '113', text: 'Thank you all for the love, order via DM', owner: { username: 'wigshop' }, created_at: '2026-12-12T08:02:00.000Z' },
  ],
};

test('provider not_found means an empty search, other errors do not', () => {
  assert.equal(isEmptyAnswer({ code: 'not_found', message: 'ScrapeCreators found no public page for this input.', status: 404 }), true);
  assert.equal(isEmptyAnswer({ status: 404 }), true);
  assert.equal(isEmptyAnswer({ code: 'rate_limited', status: 429 }), false);
  assert.equal(isEmptyAnswer(undefined), false);
});

test('Instagram: caption first, then only real comments from other people under a Port Harcourt reel', () => {
  const posts = instagramPosts({ reels: [REEL] });
  assert.equal(posts[0].url, REEL.url);
  assert.equal(posts.length, 2); // caption + the one real comment (emoji and the owner's own reply are skipped)
  assert.equal(posts[1].url, 'https://www.instagram.com/reel/AbC123/c/111/');
  assert.equal(posts[1].profile, 'https://www.instagram.com/buyer1/');
  assert.equal(posts[1].cityKnown, true);
  // a reel that does not name Port Harcourt gives no comments
  assert.equal(instagramPosts({ reels: [{ ...REEL, caption: 'Lagos wigs' }] }).length, 1);
});

test('an Instagram comment becomes a lead with the reel as context; a plain compliment does not', () => {
  const c = instagramPosts({ reels: [REEL] })[1];
  const r = parseOtherPost('instagram', c, NOW);
  assert.ok(r.ok, JSON.stringify(r));
  if (r.ok) {
    assert.equal(r.lead.contact, 'https://www.instagram.com/buyer1/');
    assert.match(r.lead.text, /wigshop/);
    assert.equal(r.lead.platform, 'instagram.com');
  }
  const nice = parseOtherPost('instagram', { ...c, text: 'This is so beautiful, congratulations to you' }, NOW);
  assert.equal(nice.ok, false);
});

test('cityKnown only skips the city check; the X post without a city is still rejected', () => {
  const p = { id: '1', username: 'abc', url: 'https://x.com/abc/status/1', text: 'I need a plumber urgently', created_at: '2026-12-12T09:00:00Z' };
  assert.deepEqual(parseXPost(p, NOW), { ok: false, reason: 'not Port Harcourt' });
  assert.ok(parseXPost(p, NOW, { cityKnown: true }).ok);
});

test('more real requests are recognised (068)', () => {
  for (const t of [
    'Can anyone recommend a good electrician in Rumuola?',
    'Does anybody sell used iPhone 12 in Port Harcourt?',
    'Looking to buy a used Toyota Camry in Port Harcourt',
    'In search of a 2 bedroom flat in Woji',
    'Any good plumber in Port Harcourt?',
    'Where to get a generator repaired in Port Harcourt',
  ]) {
    assert.ok(detectAction(t), `action: ${t}`);
    assert.equal(judgeIntent(t).ok, true, `intent: ${t} ${JSON.stringify(judgeIntent(t))}`);
  }
});

test('adverts and chatter are still rejected after the wider asks (068)', () => {
  for (const t of [
    'Merry Christmas Port Harcourt! Enjoy the festive season.',
    'We are a reliable supplier in Port Harcourt. Place an order now.',
    'Can anyone say how much they love Port Harcourt this December',
  ]) assert.equal(judgeIntent(t).ok, false, t);
});
