import test from 'node:test';
import assert from 'node:assert/strict';
import { roundCap, buildBrief, readItems, readStatus } from './agent';
import { ROUND_CAP } from './agent-limits';

const NOW = new Date('2026-12-13T12:00:00Z');

test('roundCap takes the smallest of the round cap, the press left and today left', () => {
  assert.equal(roundCap(5000, 1500), ROUND_CAP);
  assert.equal(roundCap(5000, 300), 300);
  assert.equal(roundCap(120, 1500), 120);
  assert.equal(roundCap(-5, 1500), 0);
});

test('the brief names the thing, the 7 day start date, the city and the rules', () => {
  const b = buildBrief({ thing: 'a plumber', now: NOW, days: 7, skip: [] });
  assert.match(b, /a plumber/);
  assert.match(b, /2026-12-06/);
  assert.match(b, /Port Harcourt/);
  assert.match(b, /Never guess a date/);
  assert.match(b, /Never log in/);
  assert.doesNotMatch(b, /ALREADY FOUND/);
  assert.ok(b.length < 10_000);
});

test('the brief lists links already found but never goes over the prompt limit', () => {
  const skip = Array.from({ length: 400 }, (_, i) => `https://example.com/post/${i}-${'x'.repeat(40)}`);
  const b = buildBrief({ thing: 'a plumber', now: NOW, days: 7, skip });
  assert.match(b, /ALREADY FOUND/);
  assert.match(b, /post\/0-/);
  assert.ok(b.length < 10_000);
});

test('readItems finds the requests wherever they sit and drops bad rows', () => {
  const rows = [
    { url: 'https://x.com/a/status/1', quote: 'I need a plumber', platform: 'X', posted_at: '2026-12-12' },
    { url: 'not a link', quote: 'I need a plumber', platform: 'X', posted_at: '' },
    { url: 'https://example.com/2', quote: '', platform: 'web', posted_at: '' },
  ];
  assert.equal(readItems({ requests: rows }).length, 1);
  assert.equal(readItems({ data: { requests: rows } }).length, 1);
  assert.equal(readItems(rows)[0].posted_at, '2026-12-12');
  assert.deepEqual(readItems(null), []);
  assert.deepEqual(readItems('text'), []);
});

test('readStatus maps the job answer to working, done, stopped or failed', () => {
  const req = { url: 'https://example.com/1', quote: 'who knows a plumber', platform: 'web', posted_at: '' };
  assert.equal(readStatus({ status: 'processing' }).state, 'working');
  const done = readStatus({ status: 'completed', creditsUsed: 412, data: { requests: [req] } });
  assert.equal(done.state, 'done');
  assert.equal(done.credits, 412);
  assert.equal(done.items.length, 1);
  const stopped = readStatus({ status: 'failed', creditsUsed: 800, error: 'maxCredits reached', partial: { requests: [req] } });
  assert.equal(stopped.state, 'stopped');
  assert.equal(stopped.items.length, 1);
  assert.equal(readStatus({ status: 'failed', creditsUsed: 800, error: 'Credit limit reached' }).state, 'stopped');
  const failed = readStatus({ status: 'failed', error: 'site blocked' });
  assert.equal(failed.state, 'failed');
  assert.equal(failed.error, 'site blocked');
});
