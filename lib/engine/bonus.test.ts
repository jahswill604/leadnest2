import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unusedBonus, creditsLeftBySource } from './budget-calc';

test('unusedBonus: the day own allowance is spent first, the extra after it', () => {
  assert.equal(unusedBonus({ allowance: 100, bonus: 50 }, 80), 50); // never reached the extra
  assert.equal(unusedBonus({ allowance: 100, bonus: 50 }, 100), 50);
  assert.equal(unusedBonus({ allowance: 100, bonus: 50 }, 120), 30); // 20 of the extra used
  assert.equal(unusedBonus({ allowance: 100, bonus: 50 }, 150), 0);
  assert.equal(unusedBonus({ allowance: 100, bonus: 50 }, 400), 0); // never negative
  assert.equal(unusedBonus({ allowance: 100, bonus: 0 }, 10), 0);
  assert.equal(unusedBonus({ allowance: 0, bonus: 40 }, 15), 25);
});

test('extra credits raise what is left today, split the usual way', () => {
  const spent = { websites: 70, social: 130 }; // day of 200 fully used
  assert.deepEqual(creditsLeftBySource(200, spent), { websites: 0, social: 0 });
  assert.deepEqual(creditsLeftBySource(200 + 100, spent), { websites: 80, social: 20 }); // 300 total, 100 left; websites keep their half (WEBSITES_SHARE 0.5)
});
