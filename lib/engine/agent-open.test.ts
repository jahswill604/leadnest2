import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOpenBrief, buildOpenAllBrief, buildSweepBrief } from './agent-open';

const NOW = new Date('2026-12-13T12:00:00Z');
const niches = [
  { name: 'Real estate', text: 'People looking to rent, buy or sell a home.' },
  { name: 'Fashion', text: 'Tailors, outfits, shoes and bags.' },
];

test('the open all-niches brief goes wide: no site list, no site: searches, no per-platform rules', () => {
  const b = buildOpenAllBrief({ niches, now: NOW, days: 7, skip: [], credits: 400 });
  assert.match(b, /- Real estate:/);
  assert.match(b, /- Fashion:/);
  assert.match(b, /Go wide, then deep/);
  assert.match(b, /LinkedIn/);
  assert.match(b, /not only the ones named here/);
  assert.match(b, /about 400 credits/);
  assert.match(b, /2026-12-06/);
  assert.match(b, /Port Harcourt/);
  assert.match(b, /the niche, exactly as named/);
  assert.match(b, /Never log in/);
  assert.doesNotMatch(b, /site:/);
  assert.doesNotMatch(b, /WHERE TO LOOK/);
  assert.doesNotMatch(b, /PASS 1/);
  assert.doesNotMatch(b, /every one must be searched/);
  assert.ok(b.length < 8_500, `brief is ${b.length} characters`);
});

test('the open single brief names the thing, goes wide and stays under the prompt limit with a long skip list', () => {
  const skip = Array.from({ length: 400 }, (_, i) => `https://example.com/post/${i}-${'x'.repeat(40)}`);
  const b = buildOpenBrief({ thing: 'a plumber', now: NOW, days: 7, skip });
  assert.match(b, /a plumber/);
  assert.match(b, /Go wide, then deep/);
  assert.match(b, /ALREADY FOUND/);
  assert.match(b, /post\/0-/);
  assert.doesNotMatch(b, /site:/);
  assert.ok(b.length < 10_000);
  assert.doesNotMatch(buildOpenBrief({ thing: 'a plumber', now: NOW, days: 7, skip: [] }), /ALREADY FOUND/);
});

test('082j: the open brief tells the agent not to search with dates, to keep undated posts and not to stop early', () => {
  const b = buildOpenAllBrief({ niches, now: NOW, days: 7, skip: [], credits: 800 });
  assert.match(b, /Do not put dates or month names in your search words/);
  assert.match(b, /still a valid lead/);
  assert.match(b, /Do not stop early/);
  const skip = Array.from({ length: 400 }, (_, i) => `https://www.facebook.com/groups/1234567890/posts/${i}${'9'.repeat(14)}/`);
  const withSkip = buildOpenAllBrief({ niches, now: NOW, days: 7, skip, credits: 800 });
  assert.ok(withSkip.length < 10_000, `brief with a full skip list is ${withSkip.length} characters`);
});

test('082k: the open brief asks for complete coverage of many platforms and not stopping at Facebook', () => {
  const b = buildOpenAllBrief({ niches, now: NOW, days: 7, skip: [], credits: 800 });
  for (const w of ['COVERAGE', 'Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Reddit', 'Nairaland', 'Quora', 'Telegram', 'Jiji', 'Google Maps']) assert.match(b, new RegExp(w));
  assert.match(b, /do not stop at Facebook/);
  assert.doesNotMatch(b, /site:/);
});

test('082l: the sweep brief leaves nothing out, includes Facebook and all other platforms, and stays under the prompt limit', () => {
  const skip = Array.from({ length: 400 }, (_, i) => `https://www.facebook.com/groups/1234567890/posts/${i}${'9'.repeat(14)}/`);
  const b = buildSweepBrief({ niches, now: NOW, days: 7, skip, credits: 800 });
  assert.match(b, /THIS IS A SWEEP/);
  assert.match(b, /Facebook included/);
  assert.match(b, /Facebook posts, groups, pages, comments and Marketplace/);
  assert.doesNotMatch(b, /ALREADY COVERED/);
  assert.doesNotMatch(b, /Do NOT return any link/);
  assert.doesNotMatch(b, /except Facebook/);
  for (const w of ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Threads', 'Reddit', 'Nairaland', 'Quora', 'Telegram', 'Jiji', 'PropertyPro', 'Jobberman', 'Linda Ikeji', 'Google Maps', 'any other website']) assert.match(b, new RegExp(w));
  assert.match(b, /- Real estate:/);
  assert.ok(b.length < 10_000, `brief is ${b.length} characters`);
});

test('082l: every brief (open, one thing, follow-up) names Facebook and the other platforms and excludes nothing', () => {
  const all = buildOpenAllBrief({ niches, now: NOW, days: 7, skip: [], credits: 800 });
  const one = buildOpenBrief({ thing: 'a plumber', now: NOW, days: 7, skip: [] });
  for (const b of [all, one]) {
    assert.match(b, /Facebook posts, groups, pages, comments and Marketplace/);
    assert.match(b, /nothing left out/);
    assert.match(b, /Nairaland/);
    assert.doesNotMatch(b, /except Facebook|ALREADY COVERED/);
  }
});

test('082k: the normal open brief still covers Facebook and the other platforms', () => {
  const b = buildOpenAllBrief({ niches, now: NOW, days: 7, skip: [], credits: 800 });
  assert.match(b, /Facebook posts, groups, pages, comments and Marketplace/);
  assert.match(b, /Search the whole public internet, with nothing left out/);
});

test('082l: with the real nine niches and a full skip list, every all-niches brief is under the 10,000 character prompt limit', async () => {
  const { NICHES } = await import('./../site');
  const { buildFollowUpBrief } = await import('./agent-followup');
  const real = NICHES.map((n) => ({ name: n.name, text: n.text }));
  const skip = Array.from({ length: 400 }, (_, i) => `https://www.facebook.com/groups/1234567890/posts/${i}${'9'.repeat(14)}/`);
  const a = { niches: real, now: NOW, days: 7, skip, credits: 800 };
  for (const b of [buildOpenAllBrief(a), buildSweepBrief(a), buildFollowUpBrief(a)]) assert.ok(b.length < 10_000, `brief is ${b.length} characters`);
});

test('082m: every all-niches brief puts the app niches first, mixes the examples, and only the open and sweep briefs allow "Other" niches', async () => {
  const { buildFollowUpBrief } = await import('./agent-followup');
  const a = { niches, now: NOW, days: 7, skip: [], credits: 800 };
  for (const b of [buildOpenAllBrief(a), buildSweepBrief(a)]) {
    assert.match(b, /THE NICHES LISTED ABOVE COME FIRST/);
    assert.match(b, /at most about a quarter of your credits/);
    assert.match(b, /"Other: "/);
    assert.match(b, /2 bedroom flat/);
    assert.match(b, /Toyota Camry/);
  }
  const f = buildFollowUpBrief(a);
  assert.match(f, /THE NICHES LISTED ABOVE COME FIRST/);
  assert.match(f, /Do not return requests outside the listed niches/);
  assert.doesNotMatch(f, /quarter of your credits/);
});

test('082m: the single-thing brief names the app niches', async () => {
  const { NICHES } = await import('./../site');
  const b = buildOpenBrief({ thing: 'a tutor', now: NOW, days: 7, skip: [] });
  for (const n of NICHES) assert.match(b, new RegExp(n.name));
  assert.match(b, /a tutor/);
});

test('082n: the multi-niche briefs make the agent plan at least 100 ways per niche first and rotate through them; extra niches get their own 100-way plan', async () => {
  const { buildFollowUpBrief } = await import('./agent-followup');
  const a = { niches, now: NOW, days: 7, skip: [], credits: 800 };
  for (const b of [buildOpenAllBrief(a), buildSweepBrief(a), buildFollowUpBrief(a)]) {
    assert.match(b, /REQUEST PLAN \(do this before any search\): for EACH listed niche write out at least 100 different ways/);
    assert.match(b, /rotate through all 100 for every niche/);
  }
  for (const b of [buildOpenAllBrief(a), buildSweepBrief(a)]) {
    assert.match(b, /ask yourself which such niche is worth searching/);
    assert.match(b, /for each one you pick write out at least 100 ways/);
    assert.match(b, /medical/);
  }
  assert.doesNotMatch(buildFollowUpBrief(a), /ask yourself which such niche/);
  assert.match(buildOpenBrief({ thing: 'a tutor', now: NOW, days: 7, skip: [] }), /write out at least 100 different ways/);
});

test('082n: the Jobs rule is unchanged: company job adverts are still listed as not a lead', () => {
  assert.match(buildOpenAllBrief({ niches, now: NOW, days: 7, skip: [], credits: 800 }), /company job adverts and vacancies/);
});
