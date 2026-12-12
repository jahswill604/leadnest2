import test from 'node:test';
import assert from 'node:assert/strict';
import { isStalled, STALL_MS } from './research-calc';

const now = new Date('2026-12-12T12:00:00.000Z');
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
const row = (o: Partial<{ research_active: boolean; updated_at: string | null; research_lease_until: string | null }> = {}) => ({
  research_active: true,
  updated_at: ago(STALL_MS + 10_000),
  research_lease_until: null,
  ...o,
});

test('open research, quiet for too long, no step running: stalled', () => {
  assert.equal(isStalled(row(), false, now), true);
});
test('an expired lease does not hide a stall', () => {
  assert.equal(isStalled(row({ research_lease_until: ago(30_000) }), false, now), true);
});
test('a step holding the lease is not a stall', () => {
  assert.equal(isStalled(row({ research_lease_until: new Date(now.getTime() + 30_000).toISOString() }), false, now), false);
});
test('recent progress is not a stall', () => {
  assert.equal(isStalled(row({ updated_at: ago(20_000) }), false, now), false);
});
test('no open research, or paused: never stalled', () => {
  assert.equal(isStalled(row({ research_active: false }), false, now), false);
  assert.equal(isStalled(row(), true, now), false);
});
test('no timestamp: not stalled (nothing to judge)', () => {
  assert.equal(isStalled(row({ updated_at: null }), false, now), false);
});
