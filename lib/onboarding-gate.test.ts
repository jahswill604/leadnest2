import test from "node:test";
import assert from "node:assert/strict";
import { needsOnboarding, trialDaysLeft } from "./onboarding-gate";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-12-15T12:00:00Z");
const iso = (ms: number) => new Date(ms).toISOString();

test("gate: only step 5 with a chosen plan gets in", () => {
  assert.equal(needsOnboarding({ onboarding_step: 5, plan_chosen_at: "2026-12-15T10:00:00Z" }), false);
  assert.equal(needsOnboarding({ onboarding_step: 5, plan_chosen_at: null }), true);
  assert.equal(needsOnboarding({ onboarding_step: 4, plan_chosen_at: "2026-12-15T10:00:00Z" }), true);
  assert.equal(needsOnboarding({ onboarding_step: 1, plan_chosen_at: null }), true);
});

test("gate: no profile, or missing values, means onboarding is needed", () => {
  assert.equal(needsOnboarding(null), true);
  assert.equal(needsOnboarding(undefined), true);
  assert.equal(needsOnboarding({}), true);
  assert.equal(needsOnboarding({ onboarding_step: null, plan_chosen_at: null }), true);
});

test("gate: the old onboarding_completed flag is ignored", () => {
  const old = { onboarding_completed: true, onboarding_step: 1, plan_chosen_at: null } as Parameters<typeof needsOnboarding>[0];
  assert.equal(needsOnboarding(old), true);
});

test("trial days left: rounds up, last day says 1", () => {
  const ends = iso(NOW + 14 * DAY);
  assert.equal(trialDaysLeft("pro", ends, ends, NOW), 14);
  const soon = iso(NOW + 2 * 60 * 60 * 1000);
  assert.equal(trialDaysLeft("pro", soon, soon, NOW), 1);
  const mid = iso(NOW + 3 * DAY + 1000);
  assert.equal(trialDaysLeft("pro", mid, mid, NOW), 4);
});

test("trial days left: null for paid Pro, the owner, free accounts and ended trials", () => {
  const trialEnd = iso(NOW + 5 * DAY);
  // paid: the plan end was moved past the trial end
  assert.equal(trialDaysLeft("pro", trialEnd, iso(NOW + 35 * DAY), NOW), null);
  // Pro paid with no trial at all
  assert.equal(trialDaysLeft("pro", null, iso(NOW + 30 * DAY), NOW), null);
  // owner: Pro with no end date
  assert.equal(trialDaysLeft("pro", null, null, NOW), null);
  // free account
  assert.equal(trialDaysLeft("free", trialEnd, trialEnd, NOW), null);
  assert.equal(trialDaysLeft(null, null, null, NOW), null);
  // trial already ended
  const past = iso(NOW - DAY);
  assert.equal(trialDaysLeft("pro", past, past, NOW), null);
});
