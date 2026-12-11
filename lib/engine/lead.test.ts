import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLead } from './lead';
import { fingerprint } from './fingerprint';
import type { ParsedLead } from './types';

const NOW = new Date('2026-12-11T12:00:00Z');
const lead = (over: Partial<ParsedLead> = {}): ParsedLead => ({
  sourceUrl: 'https://marketsquare.africa/request/a',
  category: 'Events',
  city: 'Port Harcourt',
  title: 'Looking for a videographer urgently in Rumuola for my wedding',
  text: 'Looking for a videographer urgently in Rumuola for my wedding',
  location: 'Rumuola, Port Harcourt',
  budget: 'N50,000',
  postedAt: '2026-12-09T12:00:00.000Z',
  contact: 'https://x.com/ada_ph',
  contactKind: 'profile',
  ...over,
});

test('buildLead: strong fresh X request becomes a hot row', () => {
  const r = buildLead(lead(), NOW);
  assert.ok(r);
  assert.equal(r.temperature, 'hot');
  assert.equal(r.score, 100);
  assert.equal(r.poster, '@ada_ph');
  assert.equal(r.contact, 'https://x.com/ada_ph');
  assert.equal(r.source, 'marketsquare.africa (from X)');
  assert.equal(r.area, 'Rumuola');
  assert.equal(r.urgency, 'Urgent');
  assert.equal(r.niche, 'Events');
  assert.equal(r.fingerprint, fingerprint('https://marketsquare.africa/request/a'));
});

test('buildLead: direct post keeps the phone and has no poster', () => {
  const r = buildLead(lead({ contact: '08031234567', contactKind: 'phone' }), NOW);
  assert.ok(r);
  assert.equal(r.poster, null);
  assert.equal(r.contact, '08031234567');
  assert.equal(r.source, 'marketsquare.africa');
});

test('buildLead: quality cold lead is stored as cold', () => {
  const r = buildLead(lead({
    title: 'Looking for a used iPhone 12 in good condition around GRA', text: 'Looking for a used iPhone 12 in good condition around GRA',
    location: 'Port Harcourt', category: 'Phones', budget: 'N300,000', postedAt: '2026-11-21T12:00:00.000Z',
  }), NOW);
  assert.ok(r);
  assert.equal(r.temperature, 'cold');
  assert.equal(r.score, 60);
  assert.equal(r.area, 'GRA');
  assert.equal(r.urgency, null);
});

test('buildLead: weak cold lead and leads over 28 days are rejected', () => {
  assert.equal(buildLead(lead({ title: 'phone', text: 'phone', budget: 'Not found', postedAt: '2026-11-21T12:00:00.000Z' }), NOW), null);
  assert.equal(buildLead(lead({ postedAt: '2026-11-01T12:00:00.000Z' }), NOW), null);
});
