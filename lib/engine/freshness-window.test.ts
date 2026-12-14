import { test } from 'node:test';
import assert from 'node:assert/strict';
import { staleReason, FRESH_WINDOW_HOURS } from './freshness';

const NOW = new Date('2026-12-14T12:00:00Z');
const ago = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

test('the default window is still 24 hours for every engine that does not ask for another', () => {
  assert.equal(FRESH_WINDOW_HOURS, 24);
  assert.equal(staleReason(ago(23), NOW), null);
  assert.equal(staleReason(ago(30), NOW), 'older than 24 hours');
  assert.equal(staleReason(ago(48), NOW), 'older than 24 hours');
});

test('an engine with its own 72 hour window keeps posts up to 3 days old and drops older ones', () => {
  assert.equal(staleReason(ago(30), NOW, 72), null);
  assert.equal(staleReason(ago(70), NOW, 72), null);
  assert.equal(staleReason(ago(80), NOW, 72), 'older than 72 hours');
});
