import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOpenBrief, buildOpenAllBrief } from './agent-open';

const NOW = new Date('2026-12-13T12:00:00Z');
const niches = [
  { name: 'Real estate', text: 'People looking to rent, buy or sell a home.' },
  { name: 'Fashion', text: 'Tailors, outfits, shoes and bags.' },
];

test('the open all-niches brief goes wide: no site list, no site: searches, no per-platform rules', () => {
  const b = buildOpenAllBrief({ niches, now: NOW, days: 7, skip: [], credits: 400 });
  assert.match(b, /- Real estate:/);
  assert.match(b, /- Fashion:/);
  assert.match(b, /Go wide, then deep/);
  assert.match(b, /LinkedIn/);
  assert.match(b, /including ones not named here/);
  assert.match(b, /about 400 credits/);
  assert.match(b, /2026-12-06/);
  assert.match(b, /Port Harcourt/);
  assert.match(b, /the niche, exactly as named/);
  assert.match(b, /Never log in/);
  assert.doesNotMatch(b, /site:/);
  assert.doesNotMatch(b, /WHERE TO LOOK/);
  assert.doesNotMatch(b, /PASS 1/);
  assert.doesNotMatch(b, /every one must be searched/);
  assert.ok(b.length < 6_000, `brief is ${b.length} characters`);
});

test('the open single brief names the thing, goes wide and stays under the prompt limit with a long skip list', () => {
  const skip = Array.from({ length: 400 }, (_, i) => `https://example.com/post/${i}-${'x'.repeat(40)}`);
  const b = buildOpenBrief({ thing: 'a plumber', now: NOW, days: 7, skip });
  assert.match(b, /a plumber/);
  assert.match(b, /Go wide, then deep/);
  assert.match(b, /ALREADY FOUND/);
  assert.match(b, /post\/0-/);
  assert.doesNotMatch(b, /site:/);
  assert.ok(b.length < 10_000);
  assert.doesNotMatch(buildOpenBrief({ thing: 'a plumber', now: NOW, days: 7, skip: [] }), /ALREADY FOUND/);
});
