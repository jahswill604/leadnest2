import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, SOURCE_QUERY_CAP, sourceQueries, whereToLook, registryCounts, type SourceGroup } from './sources';
import { allowedUrl } from './judge';

test('ids are unique and every entry can be searched', () => {
  assert.equal(new Set(SOURCES.map((s) => s.id)).size, SOURCES.length);
  for (const s of SOURCES) assert.ok(s.siteQuery.length > 0, s.id);
});

test('a source is called verified only with a date and a note', () => {
  for (const s of SOURCES) if (s.verified) {
    assert.match(s.verified.on, /^\d{4}-\d{2}-\d{2}$/, s.id);
    assert.ok(s.verified.note.length > 3, s.id);
  }
  const c = registryCounts();
  assert.ok(c.verified > 0 && c.verified < c.total);
});

test('the owner list is covered, and NgCareers (bought by Jobberman) is not', () => {
  const have = (id: string) => SOURCES.some((s) => s.id === id);
  for (const id of ['jobberman', 'myjobmag', 'jooble-ng', 'bebee', 'indeed-ng', 'linkedin', 'greenhouse', 'lever', 'workable', 'workday', 'nairaland']) assert.ok(have(id), id);
  assert.ok(!SOURCES.some((s) => s.domains.includes('ngcareers.com')));
});

test('discovery-only sources are never searched by site', () => {
  const q = sourceQueries('Data analyst', 'Port Harcourt, Rivers, Nigeria', { remote: true, limit: 50 }).join('\n');
  assert.ok(!/linkedin|indeed|facebook|x\.com/.test(q));
  assert.ok(q.includes('site:jobs.lever.co'));
  assert.ok(q.includes('site:jobberman.com'));
});

test('the limit is respected and nothing repeats', () => {
  const q = sourceQueries('Accounting and finance', 'Lagos, Lagos, Nigeria', { limit: 6 });
  assert.equal(q.length, 6);
  assert.equal(new Set(q).size, 6);
  assert.ok(q.every((x) => x.includes('Accounting and finance')));
  assert.equal(sourceQueries('x', 'Lagos, Nigeria', { limit: 0 }).length, 0);
  assert.ok(sourceQueries('x', 'Lagos, Nigeria').length <= SOURCE_QUERY_CAP);
});

test('even a small limit reaches the Nigerian, global and ATS groups, whatever the niche', () => {
  for (const niche of ['Data', 'Agriculture', 'Accounting and finance', 'Hospitality']) {
    const q = sourceQueries(niche, 'Abuja, FCT, Nigeria', { limit: 4 }).join('\n');
    for (const g of ['nigerian', 'global', 'ats'] as SourceGroup[]) {
      const hosts = SOURCES.filter((s) => s.group === g && s.readable === 'yes').flatMap((s) => s.domains);
      assert.ok(hosts.some((d) => q.includes(`site:${d}`)), `${niche}: ${g}`);
    }
  }
});

test('queries use the city and the country, not the whole long place', () => {
  const q = sourceQueries('Data analyst', 'Port Harcourt, Rivers, Nigeria', { limit: 3 });
  assert.ok(q.some((x) => x.includes('Port Harcourt Nigeria')));
  assert.ok(!q.some((x) => x.includes('Rivers')));
});

test('different niches start at different hosts', () => {
  const a = sourceQueries('Agriculture', 'Lagos, Nigeria', { limit: 4 }).join('|');
  const b = sourceQueries('Data and analytics', 'Lagos, Nigeria', { limit: 4 }).join('|');
  assert.notEqual(a, b);
});

test('remote adds one remote query only when asked', () => {
  assert.ok(sourceQueries('Data', 'Lagos, Nigeria', { remote: true, limit: 50 }).some((x) => x.startsWith('remote ')));
  assert.ok(!sourceQueries('Data', 'Lagos, Nigeria', { remote: false, limit: 50 }).some((x) => x.startsWith('remote ')));
});

test('the agent text lists the groups, names the ATS hosts and tells discovery-only sources apart', () => {
  const t = whereToLook();
  for (const w of ['Jobberman', 'BeBee', 'jobs.lever.co', 'site:jobs.lever.co', 'myworkdayjobs.com', 'LinkedIn Jobs', 'Indeed Nigeria', 'SAME vacancy']) assert.ok(t.includes(w), w);
  assert.ok(t.length < 3500);
});

test('the links the app opens are still filtered by allowedUrl', () => {
  assert.equal(allowedUrl('https://jobs.lever.co/aleph/8d0fd855'), true);
  assert.equal(allowedUrl('https://ng.indeed.com/viewjob?jk=1'), false);
});
