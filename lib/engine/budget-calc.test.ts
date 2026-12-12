import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUsage, daysLeft, dailyAllowance, creditsLeftBySource } from './budget-calc';

const now = new Date('2026-12-12T12:00:00Z');

test('parseUsage reads the Firecrawl answer and rejects junk', () => {
  assert.deepEqual(parseUsage({ success: true, data: { remainingCredits: 640, billingPeriodEnd: '2026-12-30T23:59:59Z' } }), { remaining: 640, periodEnd: '2026-12-30T23:59:59Z' });
  assert.equal(parseUsage({ success: false, error: 'x' }), null);
  assert.equal(parseUsage(null), null);
});

test('daysLeft counts to the key period end, falls back to month end, never below 1', () => {
  assert.equal(daysLeft('2026-12-22T12:00:00Z', now), 10);
  assert.equal(daysLeft(null, now), 20); // Dec 12 12:00 to Jan 1 00:00 rounds up
  assert.equal(daysLeft('2026-12-01T00:00:00Z', now), 20); // period end in the past: month end
  assert.equal(daysLeft('2026-12-12T12:00:30Z', now), 1);
});

test('allowance: keys add up, 10% reserve, each over its own days left', () => {
  const a = dailyAllowance([{ remaining: 1000, periodEnd: '2026-12-22T12:00:00Z' }, { remaining: 500, periodEnd: '2026-12-22T12:00:00Z' }], now);
  assert.equal(a, 135); // (1000*0.9/10) + (500*0.9/10) = 90 + 45
  assert.equal(dailyAllowance([{ remaining: -5, periodEnd: null }], now), 0);
  assert.equal(dailyAllowance([], now), 0);
});

test('split (websites share 50%): websites are capped at their share, social takes the rest, nothing goes negative', () => {
  assert.deepEqual(creditsLeftBySource(200, { websites: 0, social: 0 }), { websites: 100, social: 100 });
  assert.deepEqual(creditsLeftBySource(200, { websites: 30, social: 0 }), { websites: 70, social: 100 });
  assert.deepEqual(creditsLeftBySource(200, { websites: 0, social: 130 }), { websites: 70, social: 0 });
  assert.deepEqual(creditsLeftBySource(200, { websites: 100, social: 0 }), { websites: 0, social: 100 });
  assert.deepEqual(creditsLeftBySource(0, { websites: 5, social: 5 }), { websites: 0, social: 0 });
});

test('the 2026-12-12 case: Market Square already past its share leaves it nothing and X keeps what is left', () => {
  assert.deepEqual(creditsLeftBySource(1378, { websites: 1023, social: 0 }), { websites: 0, social: 355 });
});
