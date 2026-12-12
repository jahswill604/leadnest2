import test from 'node:test';
import assert from 'node:assert/strict';
import { redditPosts, facebookPosts, tiktokPosts, instagramPosts } from './other-search';
import { parseOtherPost, parseSiteBlock } from './other-parse';
import { cleanDomain, parseSites, leadBlocks, blockUrl } from './site-calc';

const NOW = new Date('2026-12-11T12:00:00Z');
const TEXT = "Port Harcourt Realtors, please I'm urgently looking for a 1 bedroom apartment or a big studio apartment to rent for 3 months, preferably around Woji/Odili road.";
const WHEN = '2026-12-08T13:09:58.000Z';

test('each platform answer is read from its real shape (checked live 2026-12-12)', () => {
  assert.equal(redditPosts({ data: { alexandria: [{ data: { posts: [{ title: 'T', author: 'a', permalink: '/r/x/1', created_utc: 1796000000 }] } }] } })[0].url, 'https://www.reddit.com/r/x/1');
  const fb = facebookPosts({ data: { alexandria: [{ data: { items: 10, output: { data: { items: [{ text: 'hi', url: 'https://f/1', authorName: 'N', authorUrl: 'https://f/n', createdUtc: 1796000000 }] } } } }] } });
  assert.equal(fb[0].profile, 'https://f/n');
  assert.ok(fb[0].postedAt);
  assert.equal(tiktokPosts({ search_item_list: [{ desc: 'd', url: 'https://t/1', author: { unique_id: 'u' }, create_time: 1796000000 }] })[0].profile, 'https://www.tiktok.com/@u');
  assert.equal(instagramPosts({ reels: [{ caption: 'c', url: 'https://i/1', owner: { username: 'u' }, taken_at: '2026-12-10T17:07:23.000Z' }] })[0].profile, 'https://www.instagram.com/u/');
  assert.deepEqual(redditPosts({ posts: [] }), []);
});

test('Instagram accepts a profile contact; Reddit and websites need a phone number', () => {
  const p = { url: 'https://i/1', text: TEXT, name: 'u', profile: 'https://www.instagram.com/u/', postedAt: WHEN };
  const ig = parseOtherPost('instagram', p, NOW);
  assert.ok(ig.ok && ig.lead.contactKind === 'profile' && ig.lead.platform === 'instagram.com');
  assert.deepEqual(parseOtherPost('reddit', p, NOW), { ok: false, reason: 'no phone number' });
  const r = parseOtherPost('reddit', { ...p, text: `${TEXT} Call 08031234567.` }, NOW);
  assert.ok(r.ok && r.lead.contact === '08031234567');
  assert.deepEqual(parseOtherPost('tiktok', { ...p, postedAt: null }, NOW), { ok: false, reason: 'no posted date' });
  assert.ok(parseSiteBlock('nairaland.com', 'https://n/1#a', `${TEXT} 08031234567`, NOW).ok);
});

test('site rules: domains, the AI answer, phone blocks', () => {
  assert.equal(cleanDomain('https://www.Example.com.ng/path'), 'example.com.ng');
  assert.equal(cleanDomain('facebook.com'), null);
  assert.equal(cleanDomain('not a domain'), null);
  assert.deepEqual(parseSites('{"sites":["a.com","A.com","x.com","b.ng"]}'), ['a.com', 'b.ng']);
  assert.deepEqual(parseSites('sorry'), []);
  const md = `Intro\n\nNeed a plumber in Port Harcourt urgently, call 08031234567 today please.\n\nNo phone here in Port Harcourt at all, just words and more words.`;
  assert.equal(leadBlocks(md).length, 1);
  assert.equal(blockUrl('https://a/b#x', 't'), blockUrl('https://a/b', 't'));
});
