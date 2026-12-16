import test from 'node:test';
import assert from 'node:assert/strict';
import { readLevel, readType, readFoundType, filterWords, levelVerdict, typeVerdict } from './filters';

test('unknown input falls back to any', () => {
  assert.equal(readLevel('boss'), 'any');
  assert.equal(readLevel('senior'), 'senior');
  assert.equal(readType(undefined), 'any');
  assert.equal(readType('part_time'), 'part_time');
});

test('the type the AI read is cleaned up or null', () => {
  assert.equal(readFoundType('Full-time'), 'full_time');
  assert.equal(readFoundType('part time'), 'part_time');
  assert.equal(readFoundType('Contract'), 'contract');
  assert.equal(readFoundType('unclear'), null);
  assert.equal(readFoundType(undefined), null);
});

test('search words: nothing for any, level and type otherwise', () => {
  assert.equal(filterWords('any', 'any'), '');
  assert.equal(filterWords('junior', 'any'), 'junior entry level');
  assert.equal(filterWords('senior', 'full_time'), 'senior full time');
  assert.equal(filterWords('any', 'internship'), 'internship');
});

test('level: any keeps all, junior drops senior titles, senior drops junior jobs, unclear is flagged', () => {
  assert.deepEqual(levelVerdict('any', 'above'), { keep: true, reason: null, flag: null });
  assert.equal(levelVerdict('junior', 'above').keep, false);
  assert.deepEqual(levelVerdict('junior', 'unclear'), { keep: true, reason: null, flag: 'level not stated' });
  assert.deepEqual(levelVerdict('junior', 'junior'), { keep: true, reason: null, flag: null });
  assert.equal(levelVerdict('senior', 'junior').keep, false);
  assert.deepEqual(levelVerdict('senior', 'above'), { keep: true, reason: null, flag: null });
  assert.equal(levelVerdict('senior', 'unclear').flag, 'level not stated');
});

test('type: a different named type is dropped, an unstated one is flagged', () => {
  assert.deepEqual(typeVerdict('any', 'contract'), { keep: true, reason: null, flag: null });
  assert.deepEqual(typeVerdict('full_time', 'full_time'), { keep: true, reason: null, flag: null });
  assert.equal(typeVerdict('full_time', 'part_time').keep, false);
  assert.deepEqual(typeVerdict('part_time', null), { keep: true, reason: null, flag: 'job type not stated' });
});
