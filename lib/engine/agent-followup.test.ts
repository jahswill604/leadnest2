import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFollowUpBrief } from './agent-followup';

const NOW = new Date('2026-12-13T12:00:00Z');
const niches = [
  { name: 'Fashion', text: 'Tailors, outfits, shoes and bags that people ask for.' },
  { name: 'Events', text: 'Venues, caterers, photographers, decorators and MCs.' },
];

test('the follow-up brief names only the niches it is given, goes wide and asks for more searches', () => {
  const b = buildFollowUpBrief({ niches, now: NOW, days: 7, skip: [], credits: 400 });
  assert.match(b, /- Fashion:/);
  assert.match(b, /- Events:/);
  assert.doesNotMatch(b, /- Cars:/);
  assert.match(b, /at least 4 differently worded searches/);
  assert.match(b, /Go wide, then deep/);
  assert.match(b, /abeg who fit/);
  assert.match(b, /about 400 credits/);
  assert.match(b, /2026-12-06/);
  assert.match(b, /the niche, exactly as named/);
  assert.match(b, /Never log in/);
  assert.doesNotMatch(b, /site:/);
  assert.doesNotMatch(b, /ALREADY FOUND/);
  assert.ok(b.length < 7_500, `brief is ${b.length} characters`);
});

test('the follow-up brief lists links already found but stays under the prompt limit', () => {
  const skip = Array.from({ length: 400 }, (_, i) => `https://example.com/post/${i}-${'x'.repeat(40)}`);
  const b = buildFollowUpBrief({ niches, now: NOW, days: 7, skip, credits: 400 });
  assert.match(b, /ALREADY FOUND/);
  assert.match(b, /post\/0-/);
  assert.ok(b.length < 10_000);
});
