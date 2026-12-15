import test from "node:test";
import assert from "node:assert/strict";
import { NIGERIA_STATES, DEFAULT_OPEN, checkLocation, comingSoonNote, groupOpen, isStateOpen, openCities } from "./locations";

const open = groupOpen([{ state: "Rivers", city: "Port Harcourt" }]);

test("the state list has 36 states plus FCT, each once", () => {
  assert.equal(NIGERIA_STATES.length, 37);
  assert.equal(new Set(NIGERIA_STATES).size, 37);
  assert.ok(NIGERIA_STATES.includes("Rivers"));
  assert.ok(NIGERIA_STATES.includes("FCT"));
});

test("groupOpen groups cities by state, drops blanks and repeats", () => {
  const g = groupOpen([
    { state: "Lagos", city: "Ikeja" },
    { state: "Lagos", city: "Ajah" },
    { state: "Lagos", city: "Ajah" },
    { state: "", city: "X" },
    { state: "Rivers" },
  ]);
  assert.deepEqual(g, [{ state: "Lagos", cities: ["Ajah", "Ikeja"] }]);
  assert.deepEqual(groupOpen(null), []);
  assert.deepEqual(DEFAULT_OPEN, open);
});

test("open state and city helpers", () => {
  assert.equal(isStateOpen(open, "Rivers"), true);
  assert.equal(isStateOpen(open, "Lagos"), false);
  assert.deepEqual(openCities(open, "Rivers"), ["Port Harcourt"]);
  assert.deepEqual(openCities(open, "Lagos"), []);
});

test("the note names the open places", () => {
  assert.equal(comingSoonNote(open), "For now LeadNest works in Port Harcourt only.");
  const two = groupOpen([{ state: "Rivers", city: "Port Harcourt" }, { state: "Lagos", city: "Ikeja" }]);
  assert.equal(comingSoonNote(two), "For now LeadNest works in Ikeja and Port Harcourt only.");
  assert.equal(comingSoonNote([]), "LeadNest is not open in any city yet.");
});

test("a normal user can only pick an open state and city", () => {
  assert.deepEqual(checkLocation("Rivers", "Port Harcourt", open), { ok: true, state: "Rivers", city: "Port Harcourt" });
  assert.deepEqual(checkLocation(" rivers ", "port harcourt", open), { ok: true, state: "Rivers", city: "Port Harcourt" });

  const soon = checkLocation("Lagos", "Ikeja", open);
  assert.equal(soon.ok, false);
  if (!soon.ok) {
    assert.equal(soon.field, "state");
    assert.match(soon.error, /coming soon/);
    assert.match(soon.error, /Port Harcourt only/);
  }

  const wrongCity = checkLocation("Rivers", "Lagos", open);
  assert.equal(wrongCity.ok, false);
  if (!wrongCity.ok) assert.equal(wrongCity.field, "city");

  const typo = checkLocation("Rivrs", "Port Harcourt", open);
  assert.equal(typo.ok, false);
  if (!typo.ok) assert.equal(typo.field, "state");

  assert.equal(checkLocation(undefined, undefined, open).ok, false);
  assert.equal(checkLocation("Rivers", "", open).ok, false);
});

test("the owner can pick any state; an unopened state needs a typed city", () => {
  assert.deepEqual(checkLocation("Rivers", "Port Harcourt", open, true), { ok: true, state: "Rivers", city: "Port Harcourt" });
  assert.deepEqual(checkLocation("Lagos", "Ikeja", open, true), { ok: true, state: "Lagos", city: "Ikeja" });
  const none = checkLocation("Lagos", "", open, true);
  assert.equal(none.ok, false);
  if (!none.ok) assert.equal(none.field, "city");
  assert.equal(checkLocation("Atlantis", "Ikeja", open, true).ok, false);
});
