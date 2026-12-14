import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseState, addTally, addRun, siteOf, profileOf, MAX_RUNS, type RunRecord } from './catchall-state';
import { emptyTally } from './catchall-calc';

const NOW = new Date('2026-12-14T12:00:00Z');

test('parseState gives a fresh start for nothing, junk or a broken record', () => {
  for (const raw of [undefined, null, 'x', 5, [], {}, { budget: { day: 'yesterday' } }]) {
    const s = parseState(raw, NOW, 170);
    assert.equal(s.budget.pot, 170);
    assert.equal(s.budget.day, '2026-12-14');
    assert.deepEqual(s.totals, emptyTally());
    assert.deepEqual(s.runs, []);
  }
});

test('parseState keeps a good record and cleans bad numbers', () => {
  const s = parseState({
    budget: { day: '2026-12-13', pot: 120, spentToday: 50, pausedUntil: '2026-12-14T16:00:00.000Z', why: 'resting' },
    totals: { searched: 12, credits: 24, match: 'many' },
    runs: [{ at: 'a', searched: 3, credits: 6, real: 1, unclear: 0 }, 'bad'],
    note: 'n',
  }, NOW, 170);
  assert.deepEqual(s.budget, { day: '2026-12-13', pot: 120, spentToday: 50, pausedUntil: '2026-12-14T16:00:00.000Z', why: 'resting' });
  assert.equal(s.totals.searched, 12);
  assert.equal(s.totals.match, 0); // not a number: counted as 0
  assert.equal(s.runs.length, 1);
  assert.equal(s.note, 'n');
});

test('addTally adds every field and addRun keeps only the last runs', () => {
  const a = { ...emptyTally(), searched: 2, credits: 4, match: 1 };
  const b = { ...emptyTally(), searched: 3, credits: 6, unclear: 2 };
  assert.deepEqual(addTally(a, b), { ...emptyTally(), searched: 5, credits: 10, match: 1, unclear: 2 });
  let runs: RunRecord[] = [];
  for (let i = 0; i < MAX_RUNS + 5; i++) runs = addRun(runs, { at: String(i), searched: 1, credits: 2, real: 0, unclear: 0 });
  assert.equal(runs.length, MAX_RUNS);
  assert.equal(runs[runs.length - 1]?.at, String(MAX_RUNS + 4));
});

test('siteOf names the site the way the other engines store it', () => {
  assert.equal(siteOf('instagram'), 'instagram.com');
  assert.equal(siteOf('x'), 'x.com');
  assert.equal(siteOf('threads'), 'threads.net');
  assert.equal(siteOf('jiji.ng'), 'jiji.ng');
  assert.equal(siteOf('web'), 'web');
});

test('profileOf reads the poster from the post address, and says nothing when it is not there', () => {
  assert.deepEqual(profileOf('https://www.tiktok.com/@ada_k/video/123'), { profile: 'https://www.tiktok.com/@ada_k', handle: 'ada_k' });
  assert.deepEqual(profileOf('https://www.instagram.com/ada.k/p/abc/'), { profile: 'https://www.instagram.com/ada.k/', handle: 'ada.k' });
  assert.equal(profileOf('https://www.instagram.com/p/abc/'), null); // a post address, no username in it
  assert.equal(profileOf('https://www.instagram.com/reel/abc/'), null);
  assert.deepEqual(profileOf('https://x.com/ada/status/99'), { profile: 'https://x.com/ada', handle: 'ada' });
  assert.deepEqual(profileOf('https://www.threads.net/@ada/post/1'), { profile: 'https://www.threads.net/@ada', handle: 'ada' });
  assert.equal(profileOf('https://www.linkedin.com/posts/ada-1'), null);
  assert.equal(profileOf('https://www.google.com/goto?url=https%3A%2F%2Fwww.tiktok.com%2F%40ada%2Fvideo%2F1')?.handle, 'ada'); // a google.com/goto link is opened first
  assert.equal(profileOf('not a web address'), null);
});
