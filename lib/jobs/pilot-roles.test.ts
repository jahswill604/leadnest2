import test from 'node:test';
import assert from 'node:assert/strict';
import { PILOT_ROLES, PILOT_PLACE, pilotQueries, roleById, experienceOf, keepForRole } from './pilot-roles';

test('19 pilot roles, unique ids, every role has alternative titles', () => {
  assert.equal(PILOT_ROLES.length, 19);
  assert.equal(new Set(PILOT_ROLES.map((x) => x.id)).size, 19);
  for (const x of PILOT_ROLES) assert.ok(x.titles.length >= 2, x.id);
});

test('first 5 are all levels and not remote, the other 14 are junior and remote', () => {
  assert.deepEqual(PILOT_ROLES.slice(0, 5).map((x) => [x.level, x.remote]), Array(5).fill(['any', false]));
  assert.ok(PILOT_ROLES.slice(5).every((x) => x.level === 'junior' && x.remote));
});

test('queries: one per title on site in Port Harcourt, one remote nationwide only for remote roles', () => {
  const driver = roleById('driver')!;
  const q = pilotQueries(driver);
  assert.equal(q.length, 1 + driver.titles.length);
  assert.ok(q.every((x) => !x.remote && x.query.includes('Port Harcourt, Rivers')));
  const web = roleById('frontend')!;
  const w = pilotQueries(web);
  assert.equal(w.length, 1 + web.titles.length + 1);
  assert.deepEqual(w.filter((x) => x.remote).map((x) => x.query), [`remote ${web.name} job hiring ${PILOT_PLACE.country}`]);
});

test('junior: says junior, entry level, intern, trainee, no experience needed; years do not matter', () => {
  assert.equal(experienceOf('Junior Web Developer', 'Build websites'), 'junior');
  assert.equal(experienceOf('Data Entry Clerk', 'No experience required. Fast typing.'), 'junior');
  assert.equal(experienceOf('Graduate Trainee', 'Apply now'), 'junior');
  assert.equal(experienceOf('Junior Data Analyst', '3 years of experience'), 'junior');
});

test('above: only a senior title', () => {
  assert.equal(experienceOf('Senior Data Analyst', 'Entry level friendly'), 'above');
  assert.equal(experienceOf('Lead Developer', ''), 'above');
  assert.equal(experienceOf('Engineering Manager', ''), 'above');
});

test('unclear: nothing said, and look-alike words do not trick it', () => {
  assert.equal(experienceOf('Web Developer', 'Build and maintain sites. Port Harcourt.'), 'unclear');
  assert.equal(experienceOf('Developer', 'At least 5 years of experience'), 'unclear');
  assert.equal(experienceOf('Lead Generation Specialist', 'Find leads'), 'unclear');
  assert.equal(experienceOf('Sales Rep', 'An associate degree is a plus'), 'unclear');
});

test('keepForRole: any keeps all, junior drops only "above", flags unclear', () => {
  const any = roleById('driver')!;
  const jr = roleById('frontend')!;
  assert.deepEqual(keepForRole(any, 'above'), { keep: true, flag: null });
  assert.deepEqual(keepForRole(jr, 'above'), { keep: false, flag: null });
  assert.deepEqual(keepForRole(jr, 'unclear'), { keep: true, flag: 'experience not stated' });
  assert.deepEqual(keepForRole(jr, 'junior'), { keep: true, flag: null });
});
