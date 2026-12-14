import { test } from 'node:test';
import assert from 'node:assert/strict';
import { staleReason, FRESH_WINDOW_HOURS } from './freshness';

const NOW = new Date('2026-12-14T12:00:00Z');
const ago = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

test('the default window is 72 hours for every engine that does not ask for another', () => {
  assert.equal(FRESH_WINDOW_HOURS, 72);
  assert.equal(staleReason(ago(30), NOW), null);
  assert.equal(staleReason(ago(70), NOW), null);
  assert.equal(staleReason(ago(80), NOW), 'older than 72 hours');
});

test('an engine can still pass a window of its own', () => {
  assert.equal(staleReason(ago(30), NOW, 24), 'older than 24 hours');
  assert.equal(staleReason(ago(23), NOW, 24), null);
  assert.equal(staleReason(ago(100), NOW, 120), null);
});
