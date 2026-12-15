import { test } from "node:test";
import assert from "node:assert/strict";
import { agoShort, shownCount, PAGE_SIZE } from "../lead-view";

const now = Date.parse("2026-12-15T12:00:00Z");
const at = (msAgo: number) => new Date(now - msAgo).toISOString();

test("agoShort reads naturally", () => {
  assert.equal(agoShort(at(10_000), now), "just now");
  assert.equal(agoShort(at(12 * 60_000), now), "12 min ago");
  assert.equal(agoShort(at(3 * 3_600_000), now), "3 h ago");
  assert.equal(agoShort(at(24 * 3_600_000), now), "1 day ago");
  assert.equal(agoShort(at(49 * 3_600_000), now), "2 days ago");
  assert.equal(agoShort(at(-5_000), now), "just now");
});

test("shownCount pages by 4 and never passes the total", () => {
  assert.equal(PAGE_SIZE, 4);
  assert.equal(shownCount(undefined, 30), 4);
  assert.equal(shownCount("8", 30), 8);
  assert.equal(shownCount("8", 6), 6);
  assert.equal(shownCount("abc", 30), 4);
  assert.equal(shownCount("-3", 30), 4);
  assert.equal(shownCount("1", 30), 4);
  assert.equal(shownCount("999999", 30), 4);
  assert.equal(shownCount("12", 0), 0);
});
