import test from "node:test";
import assert from "node:assert/strict";
import { leadIntent, drafts, hasHoles } from "./lead-intent";

test("intent is read from the words of the post", () => {
  assert.equal(leadIntent("Looking for a 2 bedroom flat to rent in Woji").kind, "rent");
  assert.equal(leadIntent("I want to buy a used generator").kind, "buy");
  assert.equal(leadIntent("Please who can fix my AC?").kind, "repair");
  assert.equal(leadIntent("Need someone to clean my office").kind, "hire");
  assert.equal(leadIntent("Can anyone recommend a good caterer").kind, "recommend");
  assert.equal(leadIntent("Hello").kind, "general");
});

test("a word inside another word does not count", () => {
  assert.equal(leadIntent("My current phone is slow").kind, "general");
});

test("drafts keep visible gaps until the sender fills them in", () => {
  const empty = drafts({ kind: "buy" });
  assert.equal(hasHoles(empty.comment), true);
  assert.equal(hasHoles(empty.dm), true);
  const full = drafts({ kind: "buy", name: "Ada", offer: "I sell solar panels." });
  assert.equal(hasHoles(full.comment), false);
  assert.equal(hasHoles(full.dm), false);
  assert.ok(full.comment.includes("I'm Ada."));
  assert.ok(!full.comment.includes(".."));
});

test("budget and place appear only when they are real", () => {
  const a = drafts({ kind: "rent", name: "Ada", offer: "I rent flats", place: "Woji", budget: "1.5m" });
  assert.ok(a.dm.includes("in Woji"));
  assert.ok(a.dm.includes("budget of 1.5m"));
  const b = drafts({ kind: "rent", name: "Ada", offer: "I rent flats", place: null, budget: "Not found" });
  assert.ok(!b.dm.includes("budget"));
  assert.ok(!b.dm.includes(" in "));
});

test("the public comment never carries the budget", () => {
  const a = drafts({ kind: "rent", name: "Ada", offer: "I rent flats", budget: "1.5m" });
  assert.ok(!a.comment.includes("1.5m"));
});
