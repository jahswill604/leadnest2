import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupLines, countsOf, kindOf, type LogLine } from './log-groups';

let n = 0;
const at = (s: number) => new Date(Date.UTC(2026, 11, 14, 21, 0, s)).toISOString();
const L = (s: number, message: string, source = 'research'): LogLine => ({ id: ++n, at: at(s), source, message });
const newestFirst = (xs: LogLine[]) => [...xs].reverse();

test('one search becomes one card with its lines inside and the result as its summary', () => {
  const lines = [
    L(0, 'Search: searching "anyone know" "Port Harcourt"'),
    L(1, 'Search: UNCLEAR, waiting for you (AI: x): https://a.com/1'),
    L(2, 'Search: SAVED lead from threads (hot, score 70): https://a.com/2'),
    L(3, 'Search: skipped (noise): a.com/3'),
    L(4, 'Search: result: 30 results, 30 new, 1 saved, 1 unclear, 6 credits.'),
    L(5, 'Search: step done: 1 searches, 6 credits, 1 real, 1 unclear, 28 noise, 0 old, 0 repeats. carrying on.'),
  ];
  const g = groupLines(newestFirst(lines), Date.parse(at(6)));
  assert.equal(g.length, 2);
  assert.equal(g[0].kind, 'line'); // the step summary is the newest card
  assert.equal(g[1].kind, 'search');
  assert.equal(g[1].title, '"anyone know" "Port Harcourt"');
  assert.equal(g[1].state, 'done');
  assert.match(g[1].summary, /30 results/);
  assert.deepEqual(countsOf(g[1]), { saved: 1, check: 1, skipped: 1 });
});

test('a search with no result yet is running while it is fresh, and cut off when it has been quiet', () => {
  const lines = [L(0, 'Search: searching "who knows"'), L(2, 'Search: UNCLEAR, waiting for you (x): https://a.com/1')];
  assert.equal(groupLines(newestFirst(lines), Date.parse(at(10)))[0].state, 'running');
  const late = groupLines(newestFirst(lines), Date.parse(at(200)))[0];
  assert.equal(late.state, 'done');
  assert.equal(late.summary, 'stopped before it finished');
});

test('a failed search is marked failed; other lines inside an open search do not close it; repeated single lines fold', () => {
  const lines = [
    L(0, 'Search: searching "a"'),
    L(1, 'Round skipped: today\'s credits are used up'),
    L(2, 'Search: search failed (1 in a row): Firecrawl search 500'),
    L(3, 'Round skipped: today\'s credits are used up'),
    L(4, 'Round skipped: today\'s credits are used up'),
  ];
  const g = groupLines(newestFirst(lines), Date.parse(at(5)));
  const search = g.find((x) => x.kind === 'search')!;
  assert.equal(search.state, 'failed');
  const skipped = g.filter((x) => x.kind === 'line' && x.title.startsWith('Round skipped'));
  assert.equal(skipped.length, 1); // all three identical lines fold into one card
  assert.equal(skipped[0].repeats, 3);
});

test('kindOf', () => {
  assert.equal(kindOf('Search: SAVED lead'), 'saved');
  assert.equal(kindOf('UNCLEAR, waiting for you'), 'check');
  assert.equal(kindOf('Search: skipped (noise): x'), 'skipped');
  assert.equal(kindOf('search failed (1 in a row)'), 'error');
  assert.equal(kindOf('hello'), 'plain');
});

test('indented runner lines ("Search:   result:") still close the card', () => {
  const lines = [L(0, 'Search: searching "a"'), L(1, 'Search:   got 5 results, checking each one.'), L(2, 'Search:   result: 5 results, 5 new, 0 saved, 0 unclear, 4 credits.')];
  const g = groupLines(newestFirst(lines), Date.parse(at(3)));
  assert.equal(g[0].state, 'done');
  assert.match(g[0].summary, /^5 results/);
  assert.equal(g[0].lines.length, 1);
});
