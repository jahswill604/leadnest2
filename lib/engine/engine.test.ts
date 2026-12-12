import test from 'node:test';
import assert from 'node:assert/strict';
import { ageInDays, decide, detectAction, detectSpecific, detectUrgency, freshnessPoints, labelFor, scoreLead } from './score';
import { parseRequestPage, parsePosted, normalizePhone } from './parse';
import { newRequestUrls, parseLocs, readSitemapUrls } from './sitemap';
import { fingerprint } from './fingerprint';

const NOW = new Date('2026-12-11T12:00:00Z');
const base = { clearAction: true, urgent: true, specific: true, hasBudget: true, contact: 'profile' as const, ageDays: 1 };

test('score adds the section 8.3 parts and caps at 100', () => {
  assert.equal(scoreLead(base), 30 + 20 + 15 + 10 + 5 + 20);
  assert.equal(scoreLead({ ...base, contact: 'phone' }), 100);
  assert.equal(scoreLead({ clearAction: false, urgent: false, specific: false, hasBudget: false, contact: 'none', ageDays: 20 }), 15);
});

test('freshness points by age', () => {
  assert.deepEqual([0, 3, 4, 7, 8, 14, 15].map(freshnessPoints), [20, 20, 15, 15, 8, 8, 0]);
});

test('labels follow age and score', () => {
  assert.equal(labelFor(60, 5), 'hot');
  assert.equal(labelFor(48, 5), 'warm');
  assert.equal(labelFor(40, 5), 'cold');
  assert.equal(labelFor(90, 10), 'warm');
  assert.equal(labelFor(44, 10), 'cold');
  assert.equal(labelFor(95, 15), 'cold');
});

test('decide: cold needs score 50, age over 28 is dropped', () => {
  assert.equal(decide(55, 20).store, true);
  assert.equal(decide(49, 20).store, false);
  assert.equal(decide(90, 29).store, false);
  assert.equal(decide(60, 2).label, 'hot');
});

test('age is whole days and never negative', () => {
  assert.equal(ageInDays('2026-12-08T12:00:00Z', NOW), 3);
  assert.equal(ageInDays('2026-12-12T12:00:00Z', NOW), 0);
});

test('text detectors', () => {
  assert.ok(detectAction('Looking for a wig in Rumuola'));
  assert.ok(!detectAction('Nice weather'));
  assert.ok(detectUrgency('need it ASAP'));
  assert.ok(detectSpecific('I need a used iPhone 12 in good condition around Rumuola'));
  assert.ok(!detectSpecific('need a phone'));
});

const page = (extra: string, over: Record<string, string> = {}) => `# Need a videographer
CATEGORY: ${over.cat ?? 'Events'}
LOCATION: ${over.loc ?? 'Rumuola, Port Harcourt'}
POSTED: ${over.posted ?? '3 days ago'}
BUDGET: ${over.budget ?? 'N50,000'}
${extra}`;

test('parse: From X request becomes a profile contact', () => {
  const r = parseRequestPage('https://marketsquare.africa/request/a', page('From X https://x.com/ada_ph'), NOW);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.lead.contact, 'https://x.com/ada_ph');
    assert.equal(r.lead.contactKind, 'profile');
    assert.equal(r.lead.budget, 'N50,000');
    assert.equal(r.lead.postedAt, '2026-12-08T12:00:00.000Z');
    assert.equal(r.lead.title, 'Need a videographer');
    assert.equal(r.lead.city, 'Port Harcourt');
  }
});

test('parse: direct post needs a written phone', () => {
  const ok = parseRequestPage('u', page('Call 0803 123 4567'), NOW);
  assert.ok(ok.ok && ok.lead.contact === '08031234567' && ok.lead.contactKind === 'phone');
  const bad = parseRequestPage('u', page('no phone here'), NOW);
  assert.deepEqual(bad, { ok: false, reason: 'no contact' });
});

test('parse: rejects jobs, old and undated posts; keeps other cities with their city', () => {
  const x = 'From X https://x.com/ada_ph';
  assert.equal(parseRequestPage('u', page(x, { cat: 'Opportunity' }), NOW).ok, false);
  assert.equal(parseRequestPage('u', page(x, { cat: 'HR and recruitment' }), NOW).ok, false);
  const lagos = parseRequestPage('u', page(x, { loc: 'Lagos' }), NOW);
  assert.ok(lagos.ok && lagos.lead.city === 'Lagos');
  assert.deepEqual(parseRequestPage('u', page(x, { posted: '2026-10-01' }), NOW), { ok: false, reason: 'older than 28 days' });
  assert.deepEqual(parseRequestPage('u', page(x, { posted: 'whenever' }), NOW), { ok: false, reason: 'no posted date' });
});

test('parse: missing budget is Not found', () => {
  const r = parseRequestPage('u', page('From X https://x.com/ada_ph', { budget: 'Not specified' }), NOW);
  assert.ok(r.ok && r.lead.budget === 'Not found');
});

test('date and phone helpers', () => {
  assert.equal(parsePosted('2 hours ago', NOW), '2026-12-11T10:00:00.000Z');
  assert.equal(parsePosted('2026-12-01T08:00:00Z', NOW), '2026-12-01T08:00:00.000Z');
  assert.equal(normalizePhone('+234 803 123 4567'), '08031234567');
});

test('sitemap: new request urls only, deduped, capped', async () => {
  const xml = '<urlset><url><loc>https://m.africa/request/a</loc></url><url><loc>https://m.africa/request/b</loc></url><url><loc>https://m.africa/about</loc></url><url><loc>https://m.africa/request/a</loc></url></urlset>';
  assert.equal(parseLocs(xml).length, 4);
  assert.deepEqual(newRequestUrls(parseLocs(xml), new Set(['https://m.africa/request/b'])), ['https://m.africa/request/a']);
  assert.equal(newRequestUrls(parseLocs(xml), new Set(), 1).length, 1);
  const index = '<sitemapindex><sitemap><loc>https://m.africa/s1.xml</loc></sitemap></sitemapindex>';
  const got = await readSitemapUrls('https://m.africa/sitemap.xml', async (u) => (u.endsWith('s1.xml') ? xml : index));
  assert.equal(got.length, 4);
});

test('fingerprint is 32 hex and stable', () => {
  const f = fingerprint('https://marketsquare.africa/request/a');
  assert.match(f, /^[0-9a-f]{32}$/);
  assert.equal(f, fingerprint('https://marketsquare.africa/request/a'));
});
