import test from 'node:test';
import assert from 'node:assert/strict';
import { dateFromMeta, dateFromText, pageDate } from './page-date';

const NOW = Date.parse('2026-12-13T12:00:00Z');
const day = (s: string) => new Date(s).toISOString().slice(0, 10);

test('dateFromMeta reads the usual publish keys, in any letter case', () => {
  const p = dateFromMeta({ publishedTime: '2026-12-10T08:00:00Z' }, NOW);
  assert.equal(new Date(p as number).toISOString().slice(0, 10), '2026-12-10');
  const t = dateFromMeta({ 'Article:Published_Time': '2026-12-11T09:30:00Z' }, NOW);
  assert.equal(new Date(t as number).toISOString().slice(0, 10), '2026-12-11');
  assert.equal(dateFromMeta({ title: 'x' }, NOW), null);
});

test('dateFromMeta ignores future dates, junk and dates before 2015', () => {
  assert.equal(dateFromMeta({ datePublished: '2027-03-01' }, NOW), null);
  assert.equal(dateFromMeta({ datePublished: 'not a date' }, NOW), null);
  assert.equal(dateFromMeta({ datePublished: '2009-01-01' }, NOW), null);
});

test('dateFromText reads "3 days ago", "yesterday" and "just now"', () => {
  assert.equal(day(new Date(dateFromText('Posted 3 days ago by someone', NOW) as number).toISOString()), '2026-12-10');
  assert.equal(day(new Date(dateFromText('Yesterday I asked', NOW) as number).toISOString()), '2026-12-12');
  assert.equal(dateFromText('just now', NOW), NOW);
  assert.equal(day(new Date(dateFromText('2 weeks ago', NOW) as number).toISOString()), '2026-11-29');
});

test('dateFromText reads written dates in both orders and ISO dates', () => {
  assert.equal(day(new Date(dateFromText('Dec 9, 2026 - Port Harcourt', NOW) as number).toISOString()), '2026-12-09');
  assert.equal(day(new Date(dateFromText('Posted on 8th December 2026', NOW) as number).toISOString()), '2026-12-08');
  assert.equal(day(new Date(dateFromText('Date: 2026-12-07 10:15', NOW) as number).toISOString()), '2026-12-07');
});

test('dateFromText only looks at the top of the page and ignores nothing-dates', () => {
  assert.equal(dateFromText('I need a plumber please', NOW), null);
  assert.equal(dateFromText('x'.repeat(3000) + ' 2 days ago', NOW), null);
  assert.equal(dateFromText('Dec 9, 2031', NOW), null);
});

test('pageDate prefers the page details and says how it found the date', () => {
  const a = pageDate({ datePublished: '2026-12-10T00:00:00Z' }, '5 days ago', NOW);
  assert.equal(a?.how, 'details');
  const b = pageDate({}, '5 days ago', NOW);
  assert.equal(b?.how, 'text');
  assert.equal(pageDate({}, 'no date here', NOW), null);
});
