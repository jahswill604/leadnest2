import test from "node:test";
import assert from "node:assert/strict";
import { replies, practice } from "./lead-replies";

const hasBracket = (s: string) => /[\[\]]/.test(s);

test("a public post gets a comment, a closed-messages comment and a private message", () => {
  const r = replies({ kind: "rent", listing: false, place: "Woji" });
  assert.deepEqual(r.map((x) => x.id), ["comment", "comment-closed", "dm"]);
});

test("a listing gets one message that says request, not post", () => {
  const r = replies({ kind: "buy", listing: true });
  assert.equal(r.length, 1);
  assert.equal(r[0].id, "message");
  assert.ok(r[0].text.includes("your request"));
});

test("messages are ready to send: no brackets, even with no name and no offer", () => {
  for (const kind of ["rent", "buy", "repair", "hire", "recommend", "general"] as const) {
    for (const listing of [false, true]) for (const r of replies({ kind, listing })) assert.ok(!hasBracket(r.text), r.text);
  }
});

test("name and offer are added only when given, with clean punctuation", () => {
  const a = replies({ kind: "repair", listing: false, name: "Ada", offer: "I fix air conditioners!" });
  assert.ok(a[0].text.includes("This is Ada."));
  assert.ok(a[0].text.includes("I fix air conditioners."));
  assert.ok(a.every((r) => !r.text.includes("..") && !r.text.includes("!.")));
  assert.ok(a[2].text.startsWith("Hello, this is Ada. I saw your post."));
  const b = replies({ kind: "repair", listing: false });
  assert.ok(!b[0].text.includes("This is"));
  assert.ok(b[2].text.startsWith("Hello, I saw your post."));
});

test("place and budget appear only when real; the public comments never carry the budget", () => {
  const a = replies({ kind: "rent", listing: false, place: "Woji", budget: "1.5m" });
  assert.ok(a[2].text.includes("in Woji"));
  assert.ok(a[2].text.includes("budget of 1.5m"));
  assert.ok(!a[0].text.includes("1.5m") && !a[1].text.includes("1.5m"));
  const b = replies({ kind: "rent", listing: false, place: null, budget: "Not found" });
  assert.ok(!b[2].text.includes("budget"));
  assert.ok(!b[2].text.includes(" in "));
});

test("no message states a price or a promise of results", () => {
  for (const r of replies({ kind: "hire", listing: false })) assert.ok(!/₦|naira|guarantee|cheap/i.test(r.text));
});

test("practice: urgent first, fresh or old, public or listing", () => {
  const urgent = practice({ listing: false, urgent: true, old: false, hasPhone: false });
  assert.ok(urgent[0].startsWith("This one looks urgent"));
  assert.ok(urgent.join(" ").includes("Comment first"));
  const old = practice({ listing: true, urgent: false, old: true, hasPhone: true });
  assert.ok(old[0].includes("week old"));
  assert.ok(old.join(" ").includes("Their number is in the post"));
  assert.ok(!old.join(" ").includes("Comment first"));
  const noPhone = practice({ listing: true, urgent: false, old: false, hasPhone: false });
  assert.ok(noPhone.join(" ").includes("Send the message above"));
});
