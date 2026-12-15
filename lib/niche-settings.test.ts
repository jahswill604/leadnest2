import test from "node:test";
import assert from "node:assert/strict";
import { cleanPreferences, preferenceNicheLimit } from "./niche-settings";

const DAY = 24 * 60 * 60 * 1000;
const future = new Date(Date.now() + 5 * DAY).toISOString();
const past = new Date(Date.now() - DAY).toISOString();
const opts = (limit: number) => ({ limit, nicheNames: ["Real estate", "Cars", "Phones", "Fashion"], areaNames: ["GRA", "Rumuola"] });

test("limit: free 1, trial or paid Pro 3, Business and owner any number, ended plan 1", () => {
  assert.equal(preferenceNicheLimit("free", null, false), 1);
  assert.equal(preferenceNicheLimit(null, null, false), 1);
  assert.equal(preferenceNicheLimit("pro", future, false), 3);
  assert.equal(preferenceNicheLimit("pro", past, false), 1);
  assert.equal(preferenceNicheLimit("pro", null, false), Number.POSITIVE_INFINITY);
  assert.equal(preferenceNicheLimit("business", future, false), Number.POSITIVE_INFINITY);
  assert.equal(preferenceNicheLimit("business", past, false), 1);
  assert.equal(preferenceNicheLimit("free", null, true), Number.POSITIVE_INFINITY);
});

test("clean: keeps known niches and areas once each, drops unknown values", () => {
  const r = cleanPreferences({ niches: ["Cars", "Cars", "Boats", 5], areas: ["GRA", "Nowhere"], temperature: "hot" }, opts(3));
  assert.deepEqual(r, { ok: true, value: { niches: ["Cars"], areas: ["GRA"], temperature: "hot" } });
});

test("clean: an unknown strength becomes hot and warm", () => {
  const r = cleanPreferences({ niches: ["Cars"], areas: [], temperature: "burning" }, opts(3));
  assert.equal(r.ok && r.value.temperature, "hot_warm");
});

test("clean: no niche is refused", () => {
  assert.equal(cleanPreferences({ niches: [], areas: [], temperature: "hot" }, opts(3)).ok, false);
  assert.equal(cleanPreferences({ niches: ["Boats"], areas: [], temperature: "hot" }, opts(3)).ok, false);
});

test("clean: too many niches is refused with the right message", () => {
  const free = cleanPreferences({ niches: ["Cars", "Phones"], areas: [], temperature: "hot" }, opts(1));
  assert.equal(free.ok, false);
  assert.match(!free.ok ? free.error : "", /1 niche/);
  const pro = cleanPreferences({ niches: ["Cars", "Phones", "Fashion", "Real estate"], areas: [], temperature: "hot" }, opts(3));
  assert.equal(pro.ok, false);
  assert.match(!pro.ok ? pro.error : "", /up to 3/);
});

test("clean: Business and owner (any number) accept every niche", () => {
  const r = cleanPreferences(
    { niches: ["Cars", "Phones", "Fashion", "Real estate"], areas: [], temperature: "hot" },
    opts(Number.POSITIVE_INFINITY)
  );
  assert.equal(r.ok, true);
  assert.equal(r.ok && r.value.niches.length, 4);
});

test("clean: junk input does not crash", () => {
  assert.equal(cleanPreferences(null, opts(3)).ok, false);
  assert.equal(cleanPreferences("text", opts(3)).ok, false);
  assert.equal(cleanPreferences({ niches: "Cars" }, opts(3)).ok, false);
});
