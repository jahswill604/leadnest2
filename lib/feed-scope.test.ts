import { test } from "node:test";
import assert from "node:assert/strict";
import { feedCity, feedNiches } from "./feed-scope";

const cat = [
  { name: "Cars", listed: true, ignored: false },
  { name: "Other", listed: false, ignored: false },
];

test("own city is used only while it is listed", () => {
  assert.equal(feedCity("lagos", "Port Harcourt", ["Lagos", "Port Harcourt"]), "Lagos");
  assert.equal(feedCity("Lagos", "Port Harcourt", ["Port Harcourt"]), "Port Harcourt");
  assert.equal(feedCity(null, null, []), "Port Harcourt");
});

test("unlisted niches are hidden unless the owner switch is on", () => {
  assert.deepEqual(feedNiches(["Cars", "Other"], cat, false), ["Cars"]);
  assert.equal(feedNiches(["Cars"], cat, true), null);
  assert.deepEqual(feedNiches(["Other"], null, false), ["Other"]);
});
