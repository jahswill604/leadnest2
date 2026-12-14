import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contactActions, waNumber } from './contact-buttons';

// Made-up number for tests only.
const n = '08000000000';
const url = 'https://example.com/post';
const kinds = (contact: string, text: string) => contactActions(contact, text, url).map((a) => a.kind);

test('WhatsApp post shows WhatsApp, not Call', () => assert.deepEqual(kinds(n, 'WhatsApp me'), ['whatsapp', 'post']));
test('call post shows Call', () => assert.deepEqual(kinds(n, 'Please call me'), ['call', 'post']));
test('number with no instruction shows Call', () => assert.deepEqual(kinds(n, 'Need a plumber'), ['call', 'post']));
test('both words show both', () => assert.deepEqual(kinds(n, 'Call or WhatsApp'), ['whatsapp', 'call', 'post']));
test('WhatsApp call is WhatsApp only', () => assert.deepEqual(kinds(n, 'WhatsApp call only'), ['whatsapp', 'post']));
test('no number: post and profile only', () => assert.deepEqual(kinds('https://x.com/sample', 'WhatsApp me'), ['post', 'profile']));
test('number and profile', () => assert.deepEqual(kinds(`${n} | https://x.com/sample`, 'Hi'), ['call', 'post', 'profile']));
test('not found', () => assert.deepEqual(kinds('Not found', 'Hi'), ['post']));
test('number formats', () => {
  assert.equal(waNumber(n), '2348000000000');
  assert.equal(waNumber('+234 800 000 0000'), '2348000000000');
  assert.equal(waNumber('12345'), null);
});
