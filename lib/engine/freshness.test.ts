import test from 'node:test';
import assert from 'node:assert/strict';
import { staleReason, freshDays, FRESH_WINDOW_HOURS } from './freshness';

const BEFORE = new Date('2026-12-12T12:00:00Z');
const AFTER = new Date('2026-12-20T12:00:00Z');

test('before 13 December the 28 day rule still applies', () => {
  assert.equal(staleReason('2026-12-09T12:00:00Z', BEFORE), null);
  assert.equal(staleReason('2026-11-01T12:00:00Z', BEFORE), 'older than 28 days');
  assert.equal(freshDays(BEFORE), 28);
});
test('from 13 December only the last 24 hours pass', () => {
  assert.equal(FRESH_WINDOW_HOURS, 24);
  assert.equal(staleReason('2026-12-20T07:00:00Z', AFTER), null);
  assert.equal(staleReason('2026-12-19T13:00:00Z', AFTER), null);
  assert.equal(staleReason('2026-12-19T11:00:00Z', AFTER), 'older than 24 hours');
  assert.equal(freshDays(AFTER), 1);
});
