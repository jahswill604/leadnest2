import test from 'node:test';
import assert from 'node:assert/strict';
import { findPosts, reportedCost } from './firecrawl';

// Shape of a real x-com posts/search answer from POST /v2/scrape on 2026-12-12 (one post, text shortened).
const REAL = {
  success: true,
  data: {
    alexandria: [
      {
        provider: 'x-com',
        capability: 'posts/search',
        data: {
          data: [
            {
              id: '2128943161384808688',
              username: 'SolidBaseHQ',
              url: 'https://x.com/SolidBaseHQ/status/2128943161384808688',
              text: 'Most people lose money on the small items.',
              created_at: '2026-12-04T20:02:58.000Z',
              public_metrics: { like_count: 2 },
            },
          ],
          meta: { citations: ['https://x.com/i/status/2128943161384808688'] },
        },
        records: 1,
        freeCredits: 3,
      },
    ],
    creditsCost: 0,
  },
};

test('findPosts reads the real nested alexandria answer', () => {
  const posts = findPosts(REAL);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].username, 'SolidBaseHQ');
});

test('reportedCost reads creditsCost at the top or under data, else null', () => {
  assert.equal(reportedCost({ creditsCost: 5 }), 5);
  assert.equal(reportedCost(REAL), 0);
  assert.equal(reportedCost({ data: {} }), null);
  assert.equal(reportedCost(null), null);
});
