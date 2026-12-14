import test from 'node:test';
import assert from 'node:assert/strict';
import { phraseOf, topUpDue, newOpenerRows, MAX_WAITING_TRIALS, TOPUP_COOLDOWN_MS } from './catchall-gen-calc';

const now = new Date('2026-12-14T12:00:00Z');

test('phraseOf reads the ask phrase from a stored query', () => {
  assert.equal(phraseOf('catchall:query:"who knows" "Port Harcourt"'), 'who knows');
  assert.equal(phraseOf('"please recommend" "Port Harcourt"'), 'please recommend');
  assert.equal(phraseOf('I need'), 'I need');
});

test('topUpDue waits for the cooldown and for waiting trials to be used', () => {
  assert.equal(topUpDue(null, 0, now), true);
  assert.equal(topUpDue(new Date(now.getTime() - TOPUP_COOLDOWN_MS + 1000).toISOString(), 0, now), false);
  assert.equal(topUpDue(new Date(now.getTime() - TOPUP_COOLDOWN_MS).toISOString(), 0, now), true);
  assert.equal(topUpDue(null, MAX_WAITING_TRIALS, now), false);
});

test('newOpenerRows builds strict queries as trials and skips stored, retired and bad phrases', () => {
  const stored = ['catchall:query:"who knows" "Port Harcourt"', 'catchall:query:"abeg who fit" "Port Harcourt"'];
  const rows = newOpenerRows(['Who knows', 'anyone with', 'in need of', 'in need of', 'looking for a', 'where to get', 'hello #tag'], stored, 'T');
  assert.deepEqual(rows.map((r) => r.url), [
    'catchall:query:"anyone with" "Port Harcourt"',
    'catchall:query:"in need of" "Port Harcourt"',
    'catchall:query:"where to get" "Port Harcourt"',
  ]);
  assert.ok(rows.every((r) => r.status === 'trial' && r.tries === 0 && r.platform === 'catchall' && r.origin === 'groq'));
});

test('newOpenerRows never returns more than the limit', () => {
  const many = Array.from({ length: 20 }, (_, i) => `phrase ${String.fromCharCode(97 + i)}`);
  assert.equal(newOpenerRows(many, [], 'T', 5).length, 5);
});
