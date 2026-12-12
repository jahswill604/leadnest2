import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEntries, pickNew, byNewest } from './ms-calc';

const NOW = new Date('2026-12-12T10:00:00Z'); // 28 day rule still applies today

test('reads plain, CDATA and escaped sitemaps, with lastmod', () => {
  const plain = '<urlset><url><loc>https://x.com/requests/a</loc><lastmod>2026-12-11T08:00:00+00:00</lastmod></url><url><loc>https://x.com/requests/b</loc></url></urlset>';
  assert.deepEqual(parseEntries(plain).map((e) => e.loc), ['https://x.com/requests/a', 'https://x.com/requests/b']);
  assert.equal(parseEntries(plain)[0].lastmod, '2026-12-11T08:00:00.000Z');
  assert.equal(parseEntries(plain)[1].lastmod, null);
  const cdata = '<urlset><url><loc><![CDATA[https://x.com/requests/c?a=1&amp;b=2]]></loc></url></urlset>';
  assert.equal(parseEntries(cdata)[0].loc, 'https://x.com/requests/c?a=1&b=2');
  const escaped = '&lt;urlset&gt;&lt;url&gt;&lt;loc&gt;https://x.com/requests/d&lt;/loc&gt;&lt;/url&gt;&lt;/urlset&gt;';
  assert.equal(parseEntries(escaped)[0].loc, 'https://x.com/requests/d');
});

test('an index lists its child sitemaps', () => {
  const idx = '<sitemapindex><sitemap><loc>https://x.com/s1.xml</loc></sitemap><sitemap><loc>https://x.com/s2.xml</loc></sitemap></sitemapindex>';
  assert.deepEqual(parseEntries(idx).map((e) => e.loc), ['https://x.com/s1.xml', 'https://x.com/s2.xml']);
});

test('newest first, known and old pages left out, counts reported', () => {
  const entries = [
    { loc: 'https://x.com/requests/old', lastmod: '2026-10-01T00:00:00.000Z' },
    { loc: 'https://x.com/requests/new1', lastmod: '2026-12-11T00:00:00.000Z' },
    { loc: 'https://x.com/requests/new2', lastmod: '2026-12-12T06:00:00.000Z' },
    { loc: 'https://x.com/requests/nodate', lastmod: null },
    { loc: 'https://x.com/requests/seen', lastmod: '2026-12-12T07:00:00.000Z' },
    { loc: 'https://x.com/about', lastmod: '2026-12-12T07:00:00.000Z' },
  ];
  const r = pickNew(entries, new Set(['https://x.com/requests/seen']), NOW);
  assert.deepEqual(r.urls, ['https://x.com/requests/new2', 'https://x.com/requests/new1', 'https://x.com/requests/nodate']);
  assert.equal(r.total, 6);
  assert.equal(r.matched, 5);
  assert.equal(r.unknown, 4);
});

test('under the 24 hour rule a page changed two days ago is not read', () => {
  const now = new Date('2026-12-14T10:00:00Z');
  const r = pickNew([{ loc: 'https://x.com/requests/a', lastmod: '2026-12-12T00:00:00.000Z' }, { loc: 'https://x.com/requests/b', lastmod: '2026-12-14T01:00:00.000Z' }], new Set(), now);
  assert.deepEqual(r.urls, ['https://x.com/requests/b']);
});

test('byNewest puts undated entries last', () => {
  const l = [{ loc: 'a', lastmod: null }, { loc: 'b', lastmod: '2026-01-02T00:00:00.000Z' }, { loc: 'c', lastmod: '2026-01-03T00:00:00.000Z' }];
  assert.deepEqual([...l].sort(byNewest).map((e) => e.loc), ['c', 'b', 'a']);
});
