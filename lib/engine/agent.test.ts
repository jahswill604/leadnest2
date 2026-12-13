import test from 'node:test';
import assert from 'node:assert/strict';
import { roundCap, buildBrief, buildAllNichesBrief, readItems, readRows, readStatus, traceLines } from './agent';
import { ROUND_CAP } from './agent-limits';

const NOW = new Date('2026-12-13T12:00:00Z');

test('roundCap takes the smallest of the round cap, the press left and today left', () => {
  assert.equal(roundCap(5000, 1500), ROUND_CAP);
  assert.equal(roundCap(5000, 300), 300);
  assert.equal(roundCap(120, 1500), 120);
  assert.equal(roundCap(-5, 1500), 0);
});

test('the brief names the thing, the 7 day start date, the city and the rules', () => {
  const b = buildBrief({ thing: 'a plumber', now: NOW, days: 7, skip: [] });
  assert.match(b, /a plumber/);
  assert.match(b, /2026-12-06/);
  assert.match(b, /Port Harcourt/);
  assert.match(b, /Never guess a date/);
  assert.match(b, /Never log in/);
  assert.match(b, /RETURN EVERYTHING YOU FIND/);
  assert.match(b, /CONTEXT: LeadNest/);
  assert.match(b, /WHAT IS NOT A LEAD/);
  assert.ok(b.length < 5_800, `brief is ${b.length} characters`);
  assert.doesNotMatch(b, /ALREADY FOUND/);
  assert.ok(b.length < 10_000);
});

test('the brief lists links already found but never goes over the prompt limit', () => {
  const skip = Array.from({ length: 400 }, (_, i) => `https://example.com/post/${i}-${'x'.repeat(40)}`);
  const b = buildBrief({ thing: 'a plumber', now: NOW, days: 7, skip });
  assert.match(b, /ALREADY FOUND/);
  assert.match(b, /post\/0-/);
  assert.ok(b.length < 10_000);
});

test('readItems finds the requests wherever they sit and drops bad rows', () => {
  const rows = [
    { url: 'https://x.com/a/status/1', quote: 'I need a plumber', platform: 'X', posted_at: '2026-12-12' },
    { url: 'not a link', quote: 'I need a plumber', platform: 'X', posted_at: '' },
    { url: 'https://example.com/2', quote: '', platform: 'web', posted_at: '' },
  ];
  assert.equal(readItems({ requests: rows }).length, 1);
  assert.equal(readItems({ data: { requests: rows } }).length, 1);
  assert.equal(readItems(rows)[0].posted_at, '2026-12-12');
  assert.deepEqual(readItems(null), []);
  assert.deepEqual(readItems('text'), []);
});

test('readRows reads close field names and counts the rows it could not use', () => {
  const r = readRows({ results: [
    { link: 'https://nairaland.com/1', text: 'who knows a plumber', site: 'Nairaland', date: '2026-12-10' },
    { link: 'https://example.com/2' },
  ] });
  assert.equal(r.found, 2);
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0].quote, 'who knows a plumber');
  assert.equal(r.items[0].platform, 'Nairaland');
  assert.equal(r.items[0].posted_at, '2026-12-10');
  assert.deepEqual(readRows({ requests: [] }), { found: 0, items: [] });
});

test('readStatus maps the job answer to working, done, stopped or failed', () => {
  const req = { url: 'https://example.com/1', quote: 'who knows a plumber', platform: 'web', posted_at: '' };
  assert.equal(readStatus({ status: 'processing' }).state, 'working');
  const done = readStatus({ status: 'completed', creditsUsed: 412, data: { requests: [req] } });
  assert.equal(done.state, 'done');
  assert.equal(done.credits, 412);
  assert.equal(done.items.length, 1);
  assert.equal(done.note, undefined);
  const stopped = readStatus({ status: 'failed', creditsUsed: 800, error: 'maxCredits reached', partial: { requests: [req] } });
  assert.equal(stopped.state, 'stopped');
  assert.equal(stopped.items.length, 1);
  assert.equal(readStatus({ status: 'failed', creditsUsed: 800, error: 'Credit limit reached' }).state, 'stopped');
  assert.equal(readStatus({ status: 'failed', stopReason: 'credit_limit_reached' }).state, 'stopped');
  const failed = readStatus({ status: 'failed', error: 'site blocked' });
  assert.equal(failed.state, 'failed');
  assert.equal(failed.error, 'site blocked');
});

test('an empty answer explains itself and credits are read from either field name', () => {
  const empty = readStatus({ status: 'completed', success: true, data: { requests: [] }, credits_used: 7 });
  assert.equal(empty.state, 'done');
  assert.equal(empty.credits, 7);
  assert.equal(empty.items.length, 0);
  assert.match(empty.note ?? '', /0 rows/);
  assert.match(empty.note ?? '', /Fields: status, success, data, credits_used/);
  assert.match(empty.note ?? '', /"requests":\[\]/);
  const noData = readStatus({ status: 'completed' });
  assert.match(noData.note ?? '', /null/);
  const dropped = readStatus({ status: 'completed', data: { requests: [
    { url: 'https://example.com/1', quote: 'need a plumber' }, { url: 'oops', quote: 'need a plumber' },
  ] } });
  assert.equal(dropped.items.length, 1);
  assert.match(dropped.note ?? '', /1 of 2 rows dropped/);
});

test('traceLines turns run events into plain lines, oldest first', () => {
  const agent = { id: 'a', role: 'orchestrator', name: 'main' };
  const sub = { id: 'b', role: 'subagent', name: 'Facebook helper' };
  const ev = (eventId: string, occurredAt: string, type: string, more: object, ag = agent) => ({ eventId, occurredAt, type, agent: ag, producerSequence: 1, ...more });
  const lines = traceLines({ events: [
    ev('5', '2026-12-13T10:00:05Z', 'run.finished', { outcome: 'refused', error: { message: 'Task refused' } }),
    ev('1', '2026-12-13T10:00:01Z', 'progress.reported', { phase: 'planning', message: 'Listing search angles' }),
    ev('2', '2026-12-13T10:00:02Z', 'tool_call.started', { toolName: 'search', parameters: { query: 'need a plumber Port Harcourt' } }, sub),
    ev('3', '2026-12-13T10:00:03Z', 'tool_call.started', { toolName: 'scrape', parameters: { url: 'https://example.com/a' } }),
    ev('4', '2026-12-13T10:00:04Z', 'tool_call.finished', { toolName: 'search', result: { web: [1, 2, 3] } }, sub),
    { type: 'usage.recorded' },
  ] });
  assert.deepEqual(lines.map((l) => l.id), ['1', '2', '3', '4', '5']);
  const usage = traceLines({ events: [{ eventId: 'u1', occurredAt: '2026-12-13T10:00:06Z', type: 'usage.recorded', agent, credits: 12 }] });
  assert.match(usage[0].text, /Usage: .*"credits":12/);
  assert.equal(lines[0].text, 'planning: Listing search angles');
  assert.equal(lines[1].kind, 'search');
  assert.equal(lines[1].who, 'Facebook helper');
  assert.equal(lines[1].text, 'Searching: need a plumber Port Harcourt');
  assert.equal(lines[2].text, 'Opening: https://example.com/a');
  assert.equal(lines[3].text, 'search finished: 3 results');
  assert.equal(lines[4].kind, 'problem');
  assert.match(lines[4].text, /refused/);
  assert.deepEqual(traceLines(null), []);
  assert.deepEqual(traceLines({ events: 'x' }), []);
});

test('the all-niches brief names every niche, the budget, the niche field and stays inside the prompt limit', () => {
  const niches = [
    { name: 'Real estate', text: 'People looking to rent, buy or sell a home.' },
    { name: 'Jobs and hiring', text: 'People hiring staff.' },
    { name: 'Food and catering', text: 'Orders for meals.' },
  ];
  const b = buildAllNichesBrief({ niches, now: NOW, days: 7, skip: [], credits: 200 });
  for (const n of niches) assert.match(b, new RegExp(`- ${n.name}:`));
  assert.match(b, /about 200 credits/);
  assert.match(b, /PASS 1/);
  assert.match(b, /EVERY platform group/);
  for (const w of ['Instagram', 'TikTok', 'Reddit', 'Nairaland', 'Quora', 'classifieds']) assert.match(b, new RegExp(w));
  assert.match(b, /2026-12-06/);
  assert.match(b, /the niche, exactly as named/);
  assert.match(b, /Never log in/);
  assert.ok(b.length < 5_800, `brief is ${b.length} characters`);
  const skip = Array.from({ length: 400 }, (_, i) => `https://example.com/post/${i}-${'x'.repeat(40)}`);
  const long = buildAllNichesBrief({ niches, now: NOW, days: 7, skip, credits: 200 });
  assert.match(long, /ALREADY FOUND/);
  assert.ok(long.length < 10_000);
});

test('readItems keeps the niche the agent tagged', () => {
  const r = readItems({ requests: [{ url: 'https://example.com/1', quote: 'need a driver', niche: 'Cars' }, { url: 'https://example.com/2', quote: 'need a flat', category: 'Real estate' }, { url: 'https://example.com/3', quote: 'need a plumber' }] });
  assert.deepEqual(r.map((x) => x.niche), ['Cars', 'Real estate', '']);
});
