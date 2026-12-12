import test from 'node:test';
import assert from 'node:assert/strict';
import { queryFor, queryHost, hitOk, hostOf, tbsFor, WALL, discoverable } from './deep-calc';

test('query shape: site search or open search, phrase and city quoted', () => {
  assert.equal(queryFor('facebook.com', 'I need', 'Port Harcourt'), 'site:facebook.com "I need" "Port Harcourt"');
  assert.equal(queryFor('', 'I need', 'Port Harcourt'), '"I need" "Port Harcourt" Nigeria');
  assert.equal(queryHost('site:nairaland.com "I need" "Portharcourt"'), 'nairaland.com');
  assert.equal(queryHost('"I need" "Portharcourt" Nigeria'), '');
});

test('hits: only the searched host, never X or Market Square', () => {
  assert.equal(hitOk('https://www.facebook.com/groups/1/posts/2', 'facebook.com'), true);
  assert.equal(hitOk('https://m.facebook.com/x', 'facebook.com'), true);
  assert.equal(hitOk('https://example.com/a', 'facebook.com'), false);
  assert.equal(hitOk('https://x.com/a/status/1', ''), false);
  assert.equal(hitOk('https://marketsquare.africa/requests/a', ''), false);
  assert.equal(hitOk('https://somesite.ng/a', ''), true);
  assert.equal(hostOf('not a url'), '');
});

test('walls are social hosts; time filter follows the freshness rule', () => {
  assert.equal(WALL.test('facebook.com'), true);
  assert.equal(WALL.test('nairaland.com'), false);
  assert.equal(tbsFor(new Date('2026-12-12T10:00:00Z')), 'qdr:m'); // 28 day rule today
  assert.equal(tbsFor(new Date('2026-12-14T10:00:00Z')), 'qdr:d'); // 24 hour rule
});

test('open searches can carry an item word; new sources skip walls and giants', () => {
  assert.equal(queryFor('', 'I need', 'Port Harcourt', 'generator'), '"I need" "Port Harcourt" generator');
  assert.equal(queryHost('"I need" "Port Harcourt" generator'), '');
  assert.equal(discoverable('somesite.ng'), true);
  assert.equal(discoverable('facebook.com'), false);
  assert.equal(discoverable('en.wikipedia.org'), false);
  assert.equal(discoverable('marketsquare.africa'), false);
  assert.equal(discoverable('localhost'), false);
});
