import test from "node:test";
import assert from "node:assert/strict";
import { effectivePlan, isPaidPlan, nicheLimit, proEnded, screenNicheLimit } from "./plans";

const DAY = 24 * 60 * 60 * 1000;
const future = new Date(Date.now() + 5 * DAY).toISOString();
const past = new Date(Date.now() - DAY).toISOString();

test("niche limit: free 1, Pro 3, Pro with no end 'any', Business any", () => {
  assert.equal(nicheLimit("free"), 1);
  assert.equal(nicheLimit("pro"), 3);
  assert.equal(nicheLimit("pro", true), Number.POSITIVE_INFINITY);
  assert.equal(nicheLimit("business"), Number.POSITIVE_INFINITY);
});

test("effective plan: Pro and Business only while their time has not ended", () => {
  assert.equal(effectivePlan("pro", future), "pro");
  assert.equal(effectivePlan("pro", past), "free");
  assert.equal(effectivePlan("pro", null), "pro");
  assert.equal(effectivePlan("business", future), "business");
  assert.equal(effectivePlan("business", past), "free");
  assert.equal(effectivePlan("business", null), "business");
  assert.equal(effectivePlan("free", future), "free");
  assert.equal(effectivePlan("enterprise", future), "free");
  assert.equal(effectivePlan(null, null), "free");
});

test("ended: Pro or Business with a past end date; free and no end date are never ended", () => {
  assert.equal(proEnded("pro", past), true);
  assert.equal(proEnded("business", past), true);
  assert.equal(proEnded("pro", future), false);
  assert.equal(proEnded("business", future), false);
  assert.equal(proEnded("pro", null), false);
  assert.equal(proEnded("free", past), false);
});

test("paid plan and screen cap", () => {
  assert.equal(isPaidPlan("free"), false);
  assert.equal(isPaidPlan("pro"), true);
  assert.equal(isPaidPlan("business"), true);
  assert.equal(screenNicheLimit(Number.POSITIVE_INFINITY), 99);
  assert.equal(screenNicheLimit(3), 3);
});
