import { test } from "node:test";
import assert from "node:assert/strict";
import { PREVIEW_COLUMNS, PREVIEW_FIELDS, pickPreviews, placeOf, type PreviewRow } from "./public-preview";

// Made-up rows for tests only. They never reach the database or the site.
const NOW = Date.now();
const at = (days: number) => new Date(NOW - days * 86400000).toISOString();
const niches = new Set(["realestate", "fashion", "events", "cars"]);
const cities = new Set(["portharcourt"]);
const row = (o: Partial<PreviewRow> = {}): PreviewRow => ({
  niche: "Real estate", area: "Woji", city: "Port Harcourt", posted_at: at(1), score: 80, temperature: "hot",
  urgency: "soon", budget: "1.5m", intent_status: "clear",
  post_text: "I am Ada Obi, I want to rent a flat. Call 08030000000 or ada@example.com https://x.com/ada_o", ...o,
});
const pick = (rows: PreviewRow[]) => pickPreviews(rows, NOW, niches, cities);

test("a card has only the allowed fields and nothing from the post", () => {
  const extra = { ...row(), id: "secret-id", contact: "08030000000", poster: "Ada Obi", source_url: "https://x.com/ada_o/1" };
  const [card] = pick([extra as PreviewRow]);
  assert.deepEqual(Object.keys(card).sort(), [...PREVIEW_FIELDS].sort());
  assert.equal(card.headline, "Looking to rent");
  assert.doesNotMatch(JSON.stringify(card), /Ada|0803|@|x\.com|secret-id|flat|1\.5m/);
});

test("the query never asks for contact, name, link or id", () => {
  const cols = PREVIEW_COLUMNS.split(",").map((c) => c.trim());
  for (const c of ["id", "contact", "poster", "source_url", "source"]) assert.ok(!cols.includes(c), c);
});

test("at most three, newest first, different niches when possible", () => {
  const out = pick([row({ posted_at: at(1) }), row({ posted_at: at(2) }), row({ niche: "Fashion", posted_at: at(3) }), row({ niche: "Events", posted_at: at(4) })]);
  assert.deepEqual(out.map((c) => c.niche), ["Real estate", "Fashion", "Events"]);
});

test("fewer eligible leads means fewer cards, never filled", () => {
  assert.equal(pick([row()]).length, 1);
  assert.deepEqual(pick([]), []);
});

test("ineligible rows are left out", () => {
  const bad: Partial<PreviewRow>[] = [
    { intent_status: "unclear" }, { intent_status: null }, { posted_at: "no date" }, { posted_at: at(-2) }, { posted_at: at(28) },
    { niche: "Other" }, { city: "Lagos" }, { city: null }, { temperature: "?" }, { score: 101 },
    { temperature: "cold", score: 49 }, { posted_at: at(20), score: 49 },
  ];
  for (const b of bad) assert.deepEqual(pick([row(b)]), [], JSON.stringify(b));
});

test("an odd neighbourhood is dropped", () => {
  assert.equal(placeOf("Woji", "Port Harcourt"), "Woji, Port Harcourt");
  assert.equal(placeOf("@ada 0803", "Port Harcourt"), "Port Harcourt");
  assert.equal(placeOf("Port Harcourt", "Port Harcourt"), "Port Harcourt");
});
