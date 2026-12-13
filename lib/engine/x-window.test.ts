import test from 'node:test';
import assert from 'node:assert/strict';
import { xWindow } from './x-window';

test('before 13 December (28 day rule) a query rotates through three date slices', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  assert.deepEqual(xWindow(0, now), { from: '2026-12-11', to: '2026-12-12' });
  assert.deepEqual(xWindow(1, now), { from: '2026-12-09', to: '2026-12-10' });
  assert.deepEqual(xWindow(2, now), { from: '2026-12-06', to: '2026-12-08' });
  assert.deepEqual(xWindow(3, now), xWindow(0, now));
});

test('from 13 December (7 day rule) every try covers the whole 7 days in one call', () => {
  const now = new Date('2026-12-14T10:00:00Z');
  for (const tries of [0, 1, 2, 3, 7]) {
    assert.deepEqual(xWindow(tries, now), { from: '2026-12-07', to: '2026-12-14' });
  }
});
