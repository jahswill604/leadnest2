import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRequestPage } from './parse';
import { buildLead } from './lead';

const NOW = new Date('2026-12-11T12:00:00Z');
const URL = 'https://marketsquare.africa/requests/x-2131088744140636657/looking-for-where-to-buy-15-azelaic-acid-in-lagos';

// Real layout of a Market Square request page (scraped 2026-12-11). The first two are real
// pages (Lagos, Abuja). The Port Harcourt ones are the same pages with the city changed.
const real = (cat: string, city: string, title: string, handle: string, id: string, posted: string) =>
  `[← Browse current requests](https://marketsquare.africa/#signals)\n\n${cat} · ${city}\n\n# ${title}\n\n${city}${cat}From X\n\nLOCATION **${city}**\n\nPOSTED **${posted}**\n\n[View original post on X →](https://x.com/${handle}/status/${id}) [Find more requests](https://marketsquare.africa/#signals)`;

const lagos = real('Fashion & beauty', 'Lagos', 'Looking for where to buy 15% azelaic acid in Lagos.', 'nomsae_', '2131088744140636657', '2026-12-10T18:08:00.000Z');
const abujaJob = real('HR & recruitment', 'Abuja', 'Hiring an active content creator in Abuja.', 'IamKellyJoe', '2131063989480386998', '2026-12-10T16:30:00.000Z');
const ph = real('Fashion & beauty', 'Port Harcourt', 'Looking for where to buy 15% azelaic acid in Port Harcourt.', 'nomsae_', '2131088744140636657', '2026-12-10T18:08:00.000Z');
const phJob = real('HR & recruitment', 'Port Harcourt', 'Hiring an active content creator in Port Harcourt.', 'IamKellyJoe', '2131063989480386998', '2026-12-10T16:30:00.000Z');

test('real layout: Lagos page is kept with its real city (feature 038)', () => {
  const r = parseRequestPage(URL, lagos, NOW);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.lead.city, 'Lagos');
  const row = buildLead(r.lead, NOW);
  assert.ok(row);
  assert.equal(row.city, 'Lagos');
  assert.equal(row.area, 'Lagos');
});

test('real layout: HR and recruitment is a job post', () => {
  assert.deepEqual(parseRequestPage(URL, abujaJob, NOW), { ok: false, reason: 'job post' });
  assert.deepEqual(parseRequestPage(URL, phJob, NOW), { ok: false, reason: 'job post' });
});

test('real layout: Port Harcourt page parses and becomes a hot lead', () => {
  const r = parseRequestPage(URL, ph, NOW);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.lead.category, 'Fashion & beauty');
  assert.equal(r.lead.city, 'Port Harcourt');
  assert.equal(r.lead.location, 'Port Harcourt');
  assert.equal(r.lead.postedAt, '2026-12-10T18:08:00.000Z');
  assert.equal(r.lead.contact, 'https://x.com/nomsae_');
  assert.equal(r.lead.budget, 'Not found');
  const row = buildLead(r.lead, NOW);
  assert.ok(row);
  assert.equal(row.temperature, 'hot');
  assert.equal(row.score, 70);
  assert.equal(row.niche, 'Fashion');
  assert.equal(row.poster, '@nomsae_');
});
