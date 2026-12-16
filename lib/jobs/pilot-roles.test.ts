import test from 'node:test';
import assert from 'node:assert/strict';
import { PILOT_ROLES, PILOT_PLACE, pilotQueries, roleById, experienceOf, yearsAsked, keepForRole } from './pilot-roles';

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

test('years asked: ranges, plus, and only next to the word experience', () => {
  assert.deepEqual(yearsAsked('1-2 years of experience'), { min: 1, max: 2 });
  assert.deepEqual(yearsAsked('Minimum of 3+ years experience in sales'), { min: 3, max: Infinity });
  assert.deepEqual(yearsAsked('2 to 4 years experience'), { min: 2, max: 4 });
  assert.equal(yearsAsked('We were founded 10 years ago and love people'), null);
});

test('junior: 0-2 years, entry level, intern, no experience needed', () => {
  assert.equal(experienceOf('Data Analyst', 'You need 1-2 years of experience with SQL'), 'junior');
  assert.equal(experienceOf('Data Analyst', '2 years experience'), 'junior');
  assert.equal(experienceOf('Junior Web Developer', 'Build websites'), 'junior');
  assert.equal(experienceOf('Data Entry Clerk', 'No experience required. Fast typing.'), 'junior');
  assert.equal(experienceOf('Graduate Trainee', 'Apply now'), 'junior');
});

test('above: senior titles and 3 or more years', () => {
  assert.equal(experienceOf('Senior Data Analyst', '1 year experience'), 'above');
  assert.equal(experienceOf('Lead Developer', ''), 'above');
  assert.equal(experienceOf('Developer', 'At least 3 years of experience'), 'above');
  assert.equal(experienceOf('Developer', '2-4 years experience'), 'above');
  assert.equal(experienceOf('Developer', '5+ years of relevant experience'), 'above');
});

test('unclear: nothing said, and look-alike words do not trick it', () => {
  assert.equal(experienceOf('Web Developer', 'Build and maintain sites. Port Harcourt.'), 'unclear');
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
