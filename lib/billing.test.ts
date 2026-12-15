import { test } from "node:test";
import assert from "node:assert/strict";
import { applyPayment, paidPlan, priceKobo } from "./billing";

const NOW = Date.parse("2026-12-15T00:00:00.000Z");
const days = (n: number) => new Date(NOW + n * 86400000).toISOString();

test("price follows the plan", () => {
  assert.equal(priceKobo(paidPlan("business")), 1_000_000);
  assert.equal(priceKobo(paidPlan("anything")), 500_000);
});

test("new days are added after the time left", () => {
  assert.deepEqual(applyPayment({ plan: "pro", expiresAt: days(5) }, "pro", NOW), { plan: "pro", expiresAt: days(35) });
  assert.deepEqual(applyPayment({ plan: "pro", expiresAt: days(-5) }, "business", NOW), { plan: "business", expiresAt: days(30) });
  assert.deepEqual(applyPayment({ plan: "pro", expiresAt: days(5) }, "business", NOW), { plan: "business", expiresAt: days(35) });
});

test("Pro paid during Business never takes Business away", () => {
  assert.deepEqual(applyPayment({ plan: "business", expiresAt: days(10) }, "pro", NOW), { plan: "business", expiresAt: days(25) });
});

test("a plan with no end date is left alone", () => {
  assert.deepEqual(applyPayment({ plan: "pro", expiresAt: null }, "pro", NOW), { plan: "pro", expiresAt: null });
});
