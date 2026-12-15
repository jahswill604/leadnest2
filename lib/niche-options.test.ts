import test from "node:test";
import assert from "node:assert/strict";
import { ignoredNames, optionsFrom, toIcon, type CatalogRow } from "./niche-options";

const rows: CatalogRow[] = [
  { name: "Fashion", text: "Tailors.", icon: "bag", listed: true, ignored: false },
  { name: "Real estate", text: "Homes.", icon: "home", listed: true, ignored: false },
  { name: "Other", text: "", icon: "zzz", listed: false, ignored: false },
  { name: "HR & recruitment", text: null, icon: null, listed: false, ignored: true },
  { name: "Pets", text: "Pet needs.", icon: "briefcase", listed: true, ignored: false },
];

test("the public sees only listed niches, original order first", () => {
  const names = optionsFrom(rows, false).map((o) => o.name);
  assert.deepEqual(names, ["Real estate", "Fashion", "Pets"]);
});

test("the owner switch shows unlisted niches too, but not ignored ones", () => {
  const names = optionsFrom(rows, true).map((o) => o.name);
  assert.ok(names.includes("Other"));
  assert.ok(!names.includes("HR & recruitment"));
});

test("niches the engine found with no row yet are added only for the owner switch", () => {
  assert.ok(optionsFrom(rows, true, ["Beauty", "Fashion"]).some((o) => o.name === "Beauty"));
  assert.equal(optionsFrom(rows, true, ["Beauty", "Fashion"]).filter((o) => o.name === "Fashion").length, 1);
  assert.ok(!optionsFrom(rows, false, ["Beauty"]).some((o) => o.name === "Beauty"));
});

test("a niche with no text gets a default line; unknown icons become the briefcase", () => {
  const other = optionsFrom(rows, true).find((o) => o.name === "Other");
  assert.equal(other?.text, "Leads for Other.");
  assert.equal(other?.icon, "briefcase");
  assert.equal(toIcon("home"), "home");
  assert.equal(toIcon(undefined), "briefcase");
});

test("if the table can not be read or is empty, the 9 built in niches are used", () => {
  assert.equal(optionsFrom(null, false).length, 9);
  assert.equal(optionsFrom([], true).length, 9);
});

test("ignored names", () => {
  assert.deepEqual(ignoredNames(rows), ["HR & recruitment"]);
  assert.deepEqual(ignoredNames(null), []);
});
