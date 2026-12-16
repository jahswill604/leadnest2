import test from 'node:test';
import assert from 'node:assert/strict';
import { readJobSearch, nichesFor, JOB_NICHES } from './niches';

test('country is required', () => {
  assert.equal(readJobSearch({ country: '  ' }), null);
});

test('blank niche searches all, a focus searches one', () => {
  const all = readJobSearch({ country: 'Nigeria', niche: '' });
  assert.ok(all);
  assert.equal(nichesFor(all).length, JOB_NICHES.length);
  const one = readJobSearch({ country: 'Nigeria', niche: '  Data   analyst ' });
  assert.ok(one);
  assert.deepEqual(nichesFor(one), ['Data analyst']);
});
