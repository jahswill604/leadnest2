// Run: node --experimental-strip-types --test lib/engine/engine.test.mjs  (Node 22.6+)
// Note: source files import without .ts (for Next.js), so run against a copy with
// ".ts" added to the relative imports, or use a TS runner such as tsx.
import test from "node:test";
import assert from "node:assert/strict";
import { parseSitemap, pickNewPages } from "./sitemap.ts";
import { parseRequestPage } from "./parse.ts";
import { scoreLead, temperature, shouldStore } from "./score.ts";
import { buildLead, fingerprint } from "./lead.ts";

const NOW = new Date("2026-12-11T12:00:00Z");
const page = (o = {}) => `Fashion & beauty · ${o.city ?? "Port Harcourt"}

# ${o.title ?? "Looking for a tailor in GRA urgently to sew 3 outfits"}

LOCATION **${o.city ?? "Port Harcourt"}**

POSTED **${o.posted ?? "2026-12-10T18:23:00.000Z"}**
${o.budget ? `\nBUDGET **${o.budget}**\n` : ""}
[View original post on X →](https://x.com/kelvin_x/status/2131092548663837073)`;
const U = "https://marketsquare.africa/requests/x-1/a";

test("sitemap: keeps request pages, skips known and old, caps", () => {
  const xml = `<urlset><url><loc>https://marketsquare.africa/privacy</loc></url>
  <url><loc>${U}</loc><lastmod>2026-12-10T10:00:00Z</lastmod></url>
  <url><loc>https://marketsquare.africa/requests/x-2/b</loc><lastmod>2026-12-09T10:00:00Z</lastmod></url>
  <url><loc>https://marketsquare.africa/requests/x-3/c</loc><lastmod>2026-10-01T10:00:00Z</lastmod></url></urlset>`;
  const e = parseSitemap(xml);
  assert.equal(e.length, 3);
  assert.deepEqual(pickNewPages(e, new Set([U]), NOW), ["https://marketsquare.africa/requests/x-2/b"]);
  assert.equal(pickNewPages(e, new Set(), NOW, 1).length, 1);
});

test("parse: good Port Harcourt page", () => {
  const r = parseRequestPage(page(), U, NOW);
  assert.ok(r.ok);
  assert.equal(r.req.handle, "kelvin_x");
});

test("parse: rejects other city, job post, old, advert, no contact", () => {
  assert.equal(parseRequestPage(page({ city: "Lagos" }), U, NOW).reason, "not_port_harcourt");
  assert.equal(parseRequestPage(page().replace("Fashion & beauty", "Opportunity, HR & recruitment"), U, NOW).reason, "job_post");
  assert.equal(parseRequestPage(page({ posted: "2026-10-01T00:00:00Z" }), U, NOW).reason, "too_old");
  assert.equal(parseRequestPage(page({ title: "We sell shoes at low prices" }), U, NOW).reason, "advert");
  assert.equal(parseRequestPage(page().replace(/\[View.*$/m, ""), U, NOW).reason, "no_contact");
});

test("score and labels follow rules 8.2 and 8.3", () => {
  const s = scoreLead({ title: "Looking for a tailor in GRA urgently", budget: "N50,000", contact: "profile", hasArea: true, age: 1 });
  assert.equal(s, 30 + 20 + 15 + 10 + 5 + 20); // 100
  assert.equal(temperature(2, 60), "hot");
  assert.equal(temperature(2, 40), "warm");
  assert.equal(temperature(10, 45), "warm");
  assert.equal(temperature(10, 44), "cold");
  assert.equal(temperature(20, 99), "cold");
  assert.equal(shouldStore("cold", 49), false);
  assert.equal(shouldStore("cold", 50), true);
});

test("buildLead: row shape, contact rule, fingerprint", () => {
  const r = parseRequestPage(page(), U, NOW);
  const row = buildLead(r.req, NOW);
  assert.equal(row.contact, "https://x.com/kelvin_x");
  assert.equal(row.poster, "@kelvin_x");
  assert.equal(row.niche, "Fashion");
  assert.equal(row.area, "GRA");
  assert.equal(row.urgency, "Urgent");
  assert.equal(row.fingerprint, fingerprint(U));
  assert.equal(row.fingerprint.length, 32);
});

test("buildLead: weak old lead is not stored", () => {
  const r = parseRequestPage(page({ title: "Tailor", posted: "2026-11-20T00:00:00Z" }), U, NOW);
  assert.equal(buildLead(r.req, NOW), null);
});
