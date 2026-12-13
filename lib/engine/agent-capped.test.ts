import test from 'node:test';
import assert from 'node:assert/strict';
import { readStatus } from './agent';
import { ALL_CAP } from './agent-limits';

const req = { url: 'https://example.com/1', quote: 'who knows a plumber', platform: 'web', posted_at: '' };

test('082e: the all-niches cap is above the 200 that stopped a run at 189', () => {
  assert.ok(ALL_CAP > 200);
});

test('082e: a run stopped at its credit cap keeps what it gathered, whether it sits under partial or data', () => {
  const msg = 'Per-request credit limit reached (189 credits).';
  const viaPartial = readStatus({ status: 'failed', creditsUsed: 189, error: msg, partial: { requests: [req] } });
  assert.equal(viaPartial.state, 'stopped');
  assert.equal(viaPartial.items.length, 1);
  const viaData = readStatus({ status: 'failed', creditsUsed: 189, error: msg, data: { requests: [req] } });
  assert.equal(viaData.state, 'stopped');
  assert.equal(viaData.items.length, 1);
  const none = readStatus({ status: 'failed', creditsUsed: 189, error: msg });
  assert.equal(none.state, 'stopped');
  assert.equal(none.items.length, 0);
});
