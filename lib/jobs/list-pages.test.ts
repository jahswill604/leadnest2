import test from 'node:test';
import assert from 'node:assert/strict';
import { isListPage, jobLinksFrom, excerpt } from './list-pages';

test('search and list pages are recognised', () => {
  assert.equal(isListPage('https://www.glassdoor.com/Job/port-harcourt-data-analytics-jobs-SRCH_IL.0,13_IC2.htm'), true);
  assert.equal(isListPage('https://ng.prosple.com/entry-level-data-analyst-jobs-nigeria'), true);
  assert.equal(isListPage('https://www.jobberman.com/jobs?q=data+analyst'), true);
  assert.equal(isListPage('https://acme.com/'), true);
  assert.equal(isListPage('https://acme.com/careers'), true);
});

test('single job pages are not list pages', () => {
  assert.equal(isListPage('https://company.com/careers/junior-data-analyst-4521'), false);
  assert.equal(isListPage('https://www.myjobmag.com/job/data-analyst-at-acme-123456'), false);
  assert.equal(isListPage('https://x.com/job/junior-data-analyst'), false);
  assert.equal(isListPage('not a url'), false);
});

test('job links are taken from a list page, without lists, LinkedIn, Indeed, repeats or the page itself', () => {
  const page = [
    '[Data Analyst](https://acme.com/careers/data-analyst-4521)',
    '[Data Analyst again](https://acme.com/careers/data-analyst-4521)',
    '[All jobs](https://acme.com/jobs?q=data)',
    '[LinkedIn](https://www.linkedin.com/jobs/view/123)',
    '[Indeed](https://ng.indeed.com/viewjob?jk=abc)',
    '[About us](https://acme.com/about)',
    '[Junior Analyst](https://zed.com/vacancies/junior-analyst-99)',
    '[Self](https://list.com/jobs-in-nigeria)',
  ].join('\n');
  assert.deepEqual(jobLinksFrom(page, 'https://list.com/jobs-in-nigeria'), ['https://acme.com/careers/data-analyst-4521', 'https://zed.com/vacancies/junior-analyst-99']);
});

test('a short page is sent whole; a long page keeps a late posting date', () => {
  assert.equal(excerpt('short page'), 'short page');
  const long = `${'word '.repeat(3000)}\n${'filler line\n'.repeat(500)}Posted 14 December 2026\n${'more filler\n'.repeat(500)}`;
  const e = excerpt(long);
  assert.ok(e.length <= 9000);
  assert.ok(e.includes('Posted 14 December 2026'));
});
