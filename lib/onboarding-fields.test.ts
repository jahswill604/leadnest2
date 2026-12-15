import test from "node:test";
import assert from "node:assert/strict";
import { checkText, checkPhone, checkSocial, checkWebsite, checkAbout } from "./onboarding-fields";

test("text: trims, collapses spaces, needs 2 letters, caps at 120", () => {
  assert.deepEqual(checkText("  Ada   Obi ", "your name"), { ok: true, value: "Ada Obi" });
  assert.equal(checkText("A", "your name").ok, false);
  assert.equal(checkText("   ", "your name").ok, false);
  assert.equal(checkText(undefined, "your name").ok, false);
  assert.equal(checkText("x".repeat(121), "your name").ok, false);
  assert.equal(checkText("x".repeat(120), "your name").ok, true);
});

test("phone: accepts Nigerian formats, keeps + and digits only", () => {
  assert.deepEqual(checkPhone("0803 123 4567"), { ok: true, value: "08031234567" });
  assert.deepEqual(checkPhone("+234 803-123-4567"), { ok: true, value: "+2348031234567" });
  assert.deepEqual(checkPhone("(0803) 123.4567"), { ok: true, value: "08031234567" });
  assert.equal(checkPhone("12345").ok, false);
  assert.equal(checkPhone("1".repeat(16)).ok, false);
  assert.equal(checkPhone("call me").ok, false);
  assert.equal(checkPhone("").ok, false);
});

test("social: handle, @handle and link all become one clean https link", () => {
  assert.deepEqual(checkSocial("instagram", "my.shop"), { ok: true, value: "https://instagram.com/my.shop" });
  assert.deepEqual(checkSocial("instagram", "@my.shop"), { ok: true, value: "https://instagram.com/my.shop" });
  assert.deepEqual(checkSocial("instagram", "https://www.instagram.com/my.shop/"), { ok: true, value: "https://instagram.com/my.shop" });
  assert.deepEqual(checkSocial("instagram", "instagram.com/my.shop"), { ok: true, value: "https://instagram.com/my.shop" });
  assert.deepEqual(checkSocial("x", "twitter.com/ada_obi"), { ok: true, value: "https://twitter.com/ada_obi" });
  assert.deepEqual(checkSocial("x", "ada_obi"), { ok: true, value: "https://x.com/ada_obi" });
  assert.deepEqual(checkSocial("tiktok", "shopper"), { ok: true, value: "https://tiktok.com/@shopper" });
  assert.deepEqual(checkSocial("tiktok", "https://www.tiktok.com/@shopper"), { ok: true, value: "https://tiktok.com/@shopper" });
  assert.deepEqual(checkSocial("facebook", "https://m.facebook.com/my.page"), { ok: true, value: "https://facebook.com/my.page" });
});

test("social: empty is fine, wrong site and bad input are refused", () => {
  assert.deepEqual(checkSocial("instagram", ""), { ok: true, value: null });
  assert.deepEqual(checkSocial("instagram", undefined), { ok: true, value: null });
  assert.equal(checkSocial("instagram", "https://facebook.com/my.shop").ok, false);
  assert.equal(checkSocial("instagram", "https://instagram.com.evil.test/my.shop").ok, false);
  assert.equal(checkSocial("instagram", "javascript:alert(1)").ok, false);
  assert.equal(checkSocial("instagram", "https://instagram.com/").ok, false);
  assert.equal(checkSocial("x", "a_very_long_handle_over_fifteen").ok, false);
  assert.equal(checkSocial("instagram", "two words").ok, false);
});

test("website: adds https, refuses junk", () => {
  assert.deepEqual(checkWebsite("mybusiness.com"), { ok: true, value: "https://mybusiness.com" });
  assert.deepEqual(checkWebsite("https://www.mybusiness.ng/shop/"), { ok: true, value: "https://www.mybusiness.ng/shop" });
  assert.deepEqual(checkWebsite(""), { ok: true, value: null });
  assert.equal(checkWebsite("not a site").ok, false);
  assert.equal(checkWebsite("localhost").ok, false);
  assert.equal(checkWebsite("javascript:alert(1)").ok, false);
  assert.equal(checkWebsite("ftp://files.example.com").ok, false);
  assert.equal(checkWebsite("https://" + "a".repeat(300) + ".com").ok, false);
});

test("about: needs business, phone and at least one link", () => {
  const good = { businessName: "Obi Interiors", area: "GRA Phase 2", phone: "0803 123 4567", instagram: "@obi.interiors" };
  const r = checkAbout(good);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.values.phone, "08031234567");
    assert.equal(r.values.instagram, "https://instagram.com/obi.interiors");
    assert.equal(r.values.website, null);
  }

  const none = checkAbout({ ...good, instagram: "" });
  assert.equal(none.ok, false);
  if (!none.ok) assert.ok(none.errors.links);

  const web = checkAbout({ ...good, instagram: "", website: "obi.ng" });
  assert.equal(web.ok, true);

  const empty = checkAbout({});
  assert.equal(empty.ok, false);
  if (!empty.ok) {
    assert.ok(empty.errors.businessName && !empty.errors.area && empty.errors.phone && empty.errors.links);
  }

  // A bad link is reported on its own field, and the "add one link" message is not piled on top.
  const bad = checkAbout({ ...good, instagram: "", x: "bad handle!" });
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.ok(bad.errors.x);
    assert.equal(bad.errors.links, undefined);
  }
});

test("about: the area is optional", () => {
  const r = checkAbout({ businessName: "Obi Interiors", phone: "0803 123 4567", instagram: "@obi.interiors" });
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.values.area, "");
});
