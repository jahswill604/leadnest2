import test from 'node:test';
import assert from 'node:assert/strict';
import { isHidden, redirectTarget } from './catchall-redirect';

test('isHidden spots a Google goto link with a token, not a real post or a readable redirect', () => {
  assert.equal(isHidden('https://www.google.com/goto?url=CAES_gEBxCJF1_KE0iuVdKahNi28'), true);
  assert.equal(isHidden('https://www.instagram.com/reel/Dg2BA2hNoJg/'), false);
  assert.equal(isHidden('https://www.google.com/goto?url=https%3A%2F%2Fexample.com%2Fa'), false);
});

test('redirectTarget accepts only a 3xx answer pointing to a non-Google web address', () => {
  assert.equal(redirectTarget(302, 'https://www.instagram.com/reel/abc/'), 'https://www.instagram.com/reel/abc/');
  assert.equal(redirectTarget(200, 'https://www.instagram.com/reel/abc/'), null);
  assert.equal(redirectTarget(302, null), null);
  assert.equal(redirectTarget(302, '/relative'), null);
  assert.equal(redirectTarget(302, 'https://consent.google.com/x'), null);
  assert.equal(redirectTarget(302, 'not a url'), null);
});
