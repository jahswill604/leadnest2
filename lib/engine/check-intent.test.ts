import test from 'node:test';
import assert from 'node:assert/strict';
import { screenLead } from './check-intent';
import type { LeadRow } from './lead';

// Feature 079a: the city rule of screenLead. Without GROQ_API_KEY the AI is "not reachable", so these tests are plain and need no network.
const row = (text: string, city: string): LeadRow => ({
  source: 'x.com', source_url: 'https://x.com/someone/status/1', post_text: text, poster: '@someone', contact: 'https://x.com/someone',
  niche: 'Other', area: city, city, budget: 'Not found', urgency: null, posted_at: '2026-12-13T09:00:00Z', score: 50, temperature: 'warm', fingerprint: 'f',
});
const ONE = 'Please I need a plumber in Lagos urgently';
const TWO = 'Please I need a plumber in Port Harcourt or Lagos urgently';

async function withAi<T>(answer: string | null, run: () => Promise<T>): Promise<T> {
  const key = process.env.GROQ_API_KEY;
  const realFetch = globalThis.fetch;
  if (answer === null) delete process.env.GROQ_API_KEY;
  else {
    process.env.GROQ_API_KEY = 'test-key';
    globalThis.fetch = (async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: answer } }] }) })) as unknown as typeof fetch;
  }
  try {
    return await run();
  } finally {
    globalThis.fetch = realFetch;
    if (key === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = key;
  }
}

test('a post that names one city keeps that city and needs no AI to choose', async () => {
  const r = await withAi(null, () => screenLead(row(ONE, 'Lagos'), { chooseCity: true }));
  assert.equal(r?.city, 'Lagos');
  assert.equal(r?.intent_status, 'clear');
});

test('a post that names two cities is held as unclear when the AI cannot be reached, never dropped', async () => {
  const r = await withAi(null, () => screenLead(row(TWO, 'Port Harcourt'), { chooseCity: true }));
  assert.ok(r);
  assert.equal(r?.intent_status, 'unclear');
  assert.match(String(r?.intent_reason), /more than one city/);
  assert.equal(r?.city, 'Port Harcourt');
});

test('the AI picks the city of a two-city post', async () => {
  const r = await withAi('{"clear":true,"reason":"asks for a plumber","city":"Lagos"}', () => screenLead(row(TWO, 'Port Harcourt'), { chooseCity: true }));
  assert.equal(r?.intent_status, 'clear');
  assert.equal(r?.city, 'Lagos');
  assert.equal(r?.area, 'Lagos');
});

test('an AI answer that is not one of the cities, or says unknown, holds the post as unclear', async () => {
  for (const city of ['Kano', 'unknown']) {
    const r = await withAi(`{"clear":true,"reason":"asks for a plumber","city":"${city}"}`, () => screenLead(row(TWO, 'Port Harcourt'), { chooseCity: true }));
    assert.equal(r?.intent_status, 'unclear', city);
    assert.equal(r?.city, 'Port Harcourt', city);
  }
});

test('a two-city post the AI says is not a request stays unclear and is not moved', async () => {
  const r = await withAi('{"clear":false,"reason":"advert","city":"Lagos"}', () => screenLead(row(TWO, 'Port Harcourt'), { chooseCity: true }));
  assert.equal(r?.intent_status, 'unclear');
  assert.equal(r?.city, 'Port Harcourt');
});

test('without chooseCity nothing changes (comments keep their own city)', async () => {
  const r = await withAi(null, () => screenLead(row(TWO, 'Port Harcourt')));
  assert.equal(r?.intent_status, 'clear');
  assert.equal(r?.city, 'Port Harcourt');
});

test('079b: a Market Square request that names two cities is settled the same way, and the page city stays a choice', async () => {
  const page = (city: string) => ({ ...row('Please I need a generator moved from Lagos to Abuja', city), source: 'marketsquare.africa' });
  const held = await withAi(null, () => screenLead(page('Ibadan')));
  assert.equal(held?.intent_status, 'unclear');
  assert.equal(held?.city, 'Ibadan');
  const kept = await withAi('{"clear":true,"reason":"asks for a mover","city":"Ibadan"}', () => screenLead(page('Ibadan')));
  assert.equal(kept?.intent_status, 'clear');
  assert.equal(kept?.city, 'Ibadan');
});

test('screenLead of nothing is nothing', async () => {
  assert.equal(await screenLead(null, { chooseCity: true }), null);
});
