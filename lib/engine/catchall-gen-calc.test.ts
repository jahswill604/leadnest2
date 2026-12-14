import test from 'node:test';
import assert from 'node:assert/strict';
import { phraseOf, topUpDue, newOpenerRows, lastGroqAt, keepOrder, MAX_WAITING_TRIALS, TOPUP_COOLDOWN_MS } from './catchall-gen-calc';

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

test('lastGroqAt ignores the starting phrases', () => {
  const seedOnly = [{ origin: 'seed', generated_at: '2026-12-14T20:54:33Z' }, { origin: 'seed', generated_at: '2026-12-14T20:54:34Z' }];
  assert.equal(lastGroqAt(seedOnly), null);
  assert.equal(topUpDue(lastGroqAt(seedOnly), 0, new Date('2026-12-14T21:50:00Z')), true); // the first top-up is not held back by the seeds
  assert.equal(lastGroqAt([...seedOnly, { origin: 'groq', generated_at: '2026-12-14T21:00:00Z' }, { origin: 'groq', generated_at: '2026-12-14T22:00:00Z' }]), '2026-12-14T22:00:00Z');
  assert.equal(lastGroqAt([{ origin: null, generated_at: null }]), null);
});

test('keepOrder returns the chosen phrases best first, not in database order', () => {
  const all = [{ url: 'a', n: 1 }, { url: 'b', n: 2 }, { url: 'c', n: 3 }, { url: 'd', n: 4 }];
  const out = keepOrder([{ url: 'c' }, { url: 'a' }, { url: 'zzz' }], all);
  assert.deepEqual(out.map((r) => r.url), ['c', 'a']);
  assert.equal(out[0]?.n, 3);
});
