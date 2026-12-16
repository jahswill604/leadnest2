import test from 'node:test';
import assert from 'node:assert/strict';
import { readJobRows, readJobStatus, toRead, buildJobBrief, jobFollowUpPrompt, JOB_PROMPT_LIMIT, JOB_DAYS } from './agent-calc';

const row = {
  url: 'https://acme.com/careers/1', title: 'Data Analyst', employer_name: 'Acme Ltd', employer_type: 'employer',
  date_text: 'Posted 14 December 2026', posted_at: '2026-12-14', location_match: 'yes', employer_phone: '08012345678', phone_source: 'https://acme.com/contact',
};

function rowItem() {
  return readJobRows([row]).items[0]!;
}

test('rows are found wherever the agent nests them; rows with no link or no title are dropped', () => {
  const r = readJobRows({ data: { jobs: [row, { url: 'not a link', title: 'x' }, { url: 'https://a.com/b', title: '' }] } });
  assert.equal(r.found, 3);
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0]!.employer_phone, '08012345678');
  assert.equal(r.items[0]!.phone_source, 'https://acme.com/contact');
});

test('close field names are read', () => {
  const r = readJobRows([{ link: 'https://x.com/j/1', job_title: 'Driver', company: 'Zed Ltd', postedAt: '2026-12-15', remote: true }]);
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0]!.title, 'Driver');
  assert.equal(r.items[0]!.employer_name, 'Zed Ltd');
  assert.equal(r.items[0]!.is_remote, true);
});

test('a finished job gives its vacancies, a running one gives none', () => {
  const done = readJobStatus({ status: 'completed', creditsUsed: 42, data: { jobs: [row] } });
  assert.equal(done.state, 'done');
  assert.equal(done.credits, 42);
  assert.equal(done.items.length, 1);
  assert.equal(readJobStatus({ status: 'processing' }).state, 'working');
});

test('a job stopped at its cap keeps what it gathered; a failed one with nothing is failed', () => {
  const stopped = readJobStatus({ status: 'failed', error: 'credit limit reached', partial: { jobs: [row] } });
  assert.equal(stopped.state, 'stopped');
  assert.equal(stopped.items.length, 1);
  const failed = readJobStatus({ status: 'failed', error: 'boom' });
  assert.equal(failed.state, 'failed');
  assert.equal(failed.error, 'boom');
});

test('toRead keeps the agent claims for judge() to check, and never trusts a consultancy', () => {
  const r = toRead({ ...rowItem(), employer_type: 'recruitment agency' }, 'Nigeria');
  assert.equal(r.employer_type, 'consultancy');
  assert.equal(r.single_job, true);
  assert.equal(r.posted_on, '2026-12-14');
  assert.equal(r.location_match, 'yes');
  assert.equal(toRead({ ...rowItem(), location_match: '' }, 'Nigeria').location_match, 'unsure');
  assert.equal(toRead({ ...rowItem(), open: false }, 'Nigeria').open, false);
  assert.equal(toRead(rowItem(), 'Nigeria').employer_type, 'employer');
});

test('the window is 14 days', () => {
  assert.equal(JOB_DAYS, 14);
});

test('the brief names the place, the window, the budget and the phone rule, and stays under the prompt limit', () => {
  const skip = Array.from({ length: 400 }, (_, i) => `https://example.com/jobs/${i}`);
  const b = buildJobBrief({ niches: ['Data and analytics', 'Customer service'], place: 'Port Harcourt, Rivers, Nigeria', remote: true, level: 'Junior', jobType: 'Full-time', now: new Date('2026-12-16T10:00:00Z'), days: JOB_DAYS, credits: 100, skip });
  assert.ok(b.includes('Port Harcourt, Rivers, Nigeria'));
  assert.ok(b.includes('2026-12-02'));
  assert.ok(b.includes('the last 14 days'));
  assert.ok(b.includes('about 100 credits'));
  assert.ok(b.includes('Never guess or build a number'));
  assert.ok(b.includes('ALREADY FOUND'));
  assert.ok(b.length <= JOB_PROMPT_LIMIT);
});

test('the brief lists the registry sources: boards, BeBee, ATS site: searches and the discovery-only rule', () => {
  const b = buildJobBrief({ niches: ['Data and analytics'], place: 'Lagos, Nigeria', remote: false, level: 'Any', jobType: 'Any', now: new Date('2026-12-16T10:00:00Z'), days: JOB_DAYS, credits: 100, skip: [] });
  for (const w of ['WHERE TO LOOK', 'Jobberman', 'Jooble Nigeria', 'BeBee', 'site:jobs.lever.co', 'job-boards.greenhouse.io', 'SAME vacancy']) assert.ok(b.includes(w), w);
});

test('the follow-up asks for more in the same thread', () => {
  const p = jobFollowUpPrompt(12, 'Lagos, Nigeria');
  assert.ok(p.includes('12 vacancies'));
  assert.ok(p.includes('Lagos, Nigeria'));
  assert.ok(p.includes('last 14 days'));
});
