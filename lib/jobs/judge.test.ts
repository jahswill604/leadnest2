import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, allowedUrl } from './judge';

const today = new Date('2026-12-15T12:00:00Z');
const page = 'Data Analyst at Acme Foods Ltd. Posted: 10 December 2026. Port Harcourt.';
const good = { single_job: true, title: 'Data Analyst', employer_name: 'Acme Foods Ltd', employer_type: 'employer', date_text: '10 December 2026', posted_on: '2026-12-10', open: true, location_match: 'yes' };

test('a good job goes live', () => assert.equal(judge(good, page, today).status, 'live'));
test('old, undated or made-up dates are skipped', () => {
  assert.equal(judge({ ...good, posted_on: '2026-11-01' }, page, today).status, 'skip');
  assert.equal(judge({ ...good, date_text: '' }, page, today).status, 'skip');
  assert.equal(judge({ ...good, date_text: '14 December 2026' }, page, today).status, 'skip');
});
test('consultancy skipped, unconfirmed employer held', () => {
  assert.equal(judge({ ...good, employer_type: 'consultancy' }, page, today).status, 'skip');
  assert.equal(judge({ ...good, employer_name: 'Other Co' }, page, today).status, 'review');
});
test('LinkedIn and Indeed are not opened', () => {
  assert.equal(allowedUrl('https://ng.linkedin.com/jobs/1'), false);
  assert.equal(allowedUrl('https://ng.indeed.com/x'), false);
  assert.equal(allowedUrl('https://acme.com/careers/1'), true);
});
