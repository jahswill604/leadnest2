import test from 'node:test';
import assert from 'node:assert/strict';
import { allowedUrl, isStaticFile } from './judge';

test('static files are not job pages', () => {
  for (const u of [
    'https://www.glassdoor.com/job-search-next/assets/chevron.svg',
    'https://www.glassdoor.com/job-search-next/assets/search.svg?v=2',
    'https://example.com/static/app.js',
    'https://example.com/a/b.CSS#top',
    'https://example.com/logo.PNG',
  ]) {
    assert.equal(isStaticFile(u), true, u);
    assert.equal(allowedUrl(u), false, u);
  }
});

test('real job pages stay allowed', () => {
  for (const u of [
    'https://ng.prosple.com/entry-level-data-analyst-jobs-nigeria',
    'https://www.glassdoor.com/Job/port-harcourt-data-analytics-jobs-SRCH_IL.0,13_IC3103527_KO14,28.htm',
    'https://jobs.lever.co/acme/1234-5678',
    'https://example.com/careers/data-analyst.html',
    'https://example.com/jobs?file=report.svg',
  ]) {
    assert.equal(allowedUrl(u), true, u);
  }
});

test('linkedin and indeed stay blocked', () => {
  assert.equal(allowedUrl('https://www.linkedin.com/jobs/view/123'), false);
  assert.equal(allowedUrl('https://ng.indeed.com/viewjob?jk=abc'), false);
});

test('only http and https are allowed', () => {
  assert.equal(allowedUrl('ftp://example.com/job'), false);
});
