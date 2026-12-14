import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyRun, parseAgentRun, chooseCap, canStart, startRun, tooLong, takeBatch, markHandled, sliceOf, sliceLine, MAX_HANDLED, nextTurn, canFollowUp, followUpPrompt } from './agent-run-calc';

const t0 = new Date('2026-12-14T10:00:00Z');
const mins = (n: number) => new Date(t0.getTime() + n * 60_000);

test('cap is 100, 200 or 300, default 100', () => {
  assert.equal(chooseCap(200), 200);
  assert.equal(chooseCap('300'), 300);
  assert.equal(chooseCap(150), 100);
  assert.equal(chooseCap(undefined), 100);
});

test('unreadable saved value gives an idle empty run', () => {
  assert.deepEqual(parseAgentRun(null), emptyRun());
  assert.deepEqual(parseAgentRun('x'), emptyRun());
  assert.equal(parseAgentRun({ phase: 'working', jobId: 'abc', cap: 999 }).cap, 100);
});

test('a working run blocks a new start; Automatic rests after a run, the owner press does not', () => {
  const working = startRun(emptyRun(), 'job1', 100, t0);
  assert.equal(canStart(working, mins(5), true).ok, false);
  const ended = { ...working, phase: 'idle' as const, finishedAt: t0.toISOString() };
  assert.equal(canStart(ended, mins(60), false).ok, false);
  assert.equal(canStart(ended, mins(60), true).ok, true);
  assert.equal(canStart(ended, mins(241), false).ok, true);
  assert.equal(canStart(emptyRun(), t0, false).ok, true);
});

test('starting keeps handled links and counts the round', () => {
  const prev = { ...emptyRun(), round: 2, handled: ['https://a.com/1'], saved: 5 };
  const r = startRun(prev, 'j', 200, t0);
  assert.equal(r.round, 3);
  assert.deepEqual(r.handled, ['https://a.com/1']);
  assert.equal(r.saved, 0);
  assert.equal(r.phase, 'working');
});

test('a job is given up after 25 minutes', () => {
  const r = startRun(emptyRun(), 'j', 100, t0);
  assert.equal(tooLong(r, mins(24)), false);
  assert.equal(tooLong(r, mins(26)), true);
});

test('takeBatch skips handled links and repeats, and says how many are left', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ url: `https://x.com/p/${n}` }));
  items.push({ url: 'https://x.com/p/2/' }, { url: 'HTTPS://X.COM/p/3?utm=1' });
  const a = takeBatch(items, ['https://x.com/p/1'], 3);
  assert.deepEqual(a.batch.map((i) => i.url), ['https://x.com/p/2', 'https://x.com/p/3', 'https://x.com/p/4']);
  assert.equal(a.left, 4);
  const b = takeBatch(items, markHandled(['https://x.com/p/1'], a.batch.map((i) => i.url)), 10);
  assert.equal(b.batch.length, 4);
  assert.equal(b.left, 0);
});

test('handled list is capped', () => {
  const many = Array.from({ length: MAX_HANDLED + 50 }, (_, i) => `https://x.com/${i}`);
  const h = markHandled([], many);
  assert.equal(h.length, MAX_HANDLED);
  assert.equal(h[h.length - 1], `https://x.com/${MAX_HANDLED + 49}`);
});

test('each run gets a different slice and it wraps around', () => {
  const p = Array.from({ length: 25 }, (_, i) => `phrase ${i}`);
  const r1 = sliceOf(p, 1, 10);
  const r2 = sliceOf(p, 2, 10);
  const r3 = sliceOf(p, 3, 10);
  assert.equal(r1[0], 'phrase 0');
  assert.equal(r2[0], 'phrase 10');
  assert.equal(r3[0], 'phrase 20');
  assert.equal(r3[5], 'phrase 0'); // wrapped
  assert.equal(sliceOf(['a', 'b'], 7, 10).length, 2);
  assert.equal(sliceLine([]), '');
  assert.match(sliceLine(['who knows']), /"who knows"/);
});

test('a follow-up needs a thread, something new, room under the cap and fewer than 2 follow-ups', () => {
  const base = { ...startRun(emptyRun(), 'j', 100, t0), threadId: 'th', turnNew: 3, credits: 40 };
  assert.equal(canFollowUp(base, 20), true);
  assert.equal(canFollowUp({ ...base, threadId: null }, 20), false);
  assert.equal(canFollowUp({ ...base, turnNew: 0 }, 20), false);
  assert.equal(canFollowUp({ ...base, credits: 90 }, 20), false);
  assert.equal(canFollowUp({ ...base, followups: 2 }, 20), false);
});

test('next turn keeps the thread and the totals, resets the turn', () => {
  const r = nextTurn({ ...startRun(emptyRun(), 'j', 100, t0), threadId: 'th', saved: 4, credits: 30, turnNew: 5, counted: true, since: 'x' }, 'j2', mins(10));
  assert.equal(r.jobId, 'j2');
  assert.equal(r.threadId, 'th');
  assert.equal(r.saved, 4);
  assert.equal(r.followups, 1);
  assert.equal(r.turnNew, 0);
  assert.equal(r.counted, false);
  assert.equal(r.since, null);
  assert.match(followUpPrompt(7, ['who knows']), /7 requests/);
});
