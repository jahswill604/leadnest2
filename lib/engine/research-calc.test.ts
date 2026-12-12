import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoDecision, judgeStep, runIsStale, MAX_STEPS } from './research-calc';

const now = new Date('2026-12-12T12:00:00Z');
const row = (o: Partial<{ auto_mode: boolean; research_active: boolean; research_started_at: string | null }>) => ({ auto_mode: false, research_active: false, research_started_at: null, ...o });

test('Manual mode never starts a research by itself, but carries on one the owner started', () => {
  assert.equal(autoDecision(row({}), now).do, 'manual');
  assert.equal(autoDecision(row({ research_started_at: '2026-12-11T00:00:00Z' }), now).do, 'manual');
  assert.equal(autoDecision(row({ research_active: true, research_started_at: '2026-12-12T11:00:00Z' }), now).do, 'step');
  assert.equal(autoDecision(row({ research_active: true, research_started_at: '2026-12-11T15:00:00Z' }), now).do, 'manual');
});

test('Automatic: first run starts at once, then one run every 24 hours', () => {
  assert.equal(autoDecision(row({ auto_mode: true }), now).do, 'start');
  const waiting = autoDecision(row({ auto_mode: true, research_started_at: '2026-12-12T06:00:00Z' }), now);
  assert.equal(waiting.do, 'wait');
  assert.equal(waiting.nextAt, '2026-12-13T06:00:00.000Z');
  assert.equal(autoDecision(row({ auto_mode: true, research_started_at: '2026-12-11T11:59:00Z' }), now).do, 'start');
});

test('Automatic: an open research keeps stepping, a stale one is closed and waits for the 24 hour mark', () => {
  assert.equal(autoDecision(row({ auto_mode: true, research_active: true, research_started_at: '2026-12-12T08:00:00Z' }), now).do, 'step');
  const stale = row({ auto_mode: true, research_active: true, research_started_at: '2026-12-11T15:00:00Z' });
  assert.equal(runIsStale(stale, now), true);
  assert.equal(autoDecision({ ...stale, research_active: false }, now).do, 'wait');
});

test('judgeStep finishes on paused, used-up budget, errors, no work, step limit; carries on otherwise', () => {
  assert.equal(judgeStep({ ran: false, why: 'paused' }, 1).finished, true);
  assert.match(judgeStep({ ran: false, why: 'daily credit budget used up' }, 1).note ?? '', /credits are used up/);
  assert.deepEqual(judgeStep({ ran: true, results: [{ credits: 20 }, { credits: 15 }] }, 1), { finished: false, note: null, credits: 35 });
  assert.equal(judgeStep({ ran: true, results: [{ error: 'boom' }, { error: 'bang' }] }, 1).note, 'Stopped: boom');
  assert.equal(judgeStep({ ran: true, results: [{ credits: 0 }, { credits: 0 }] }, 1).finished, true);
  assert.equal(judgeStep({ ran: true, results: [] }, 1).finished, true);
  assert.equal(judgeStep({ ran: true, results: [{ credits: 5 }] }, MAX_STEPS).finished, true);
});
