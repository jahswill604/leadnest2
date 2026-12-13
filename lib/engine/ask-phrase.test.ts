import test from 'node:test';
import assert from 'node:assert/strict';
import { thingFromAsk } from './ask-phrase';

test('thingFromAsk drops the asking words and keeps the thing wanted', () => {
  assert.equal(thingFromAsk('need a plumber'), 'plumber');
  assert.equal(thingFromAsk('Please I need an electrician'), 'electrician');
  assert.equal(thingFromAsk('looking for the best barber'), 'best barber');
  assert.equal(thingFromAsk('plumber'), 'plumber');
  assert.equal(thingFromAsk('  "plumber"  '), 'plumber');
  assert.equal(thingFromAsk(''), '');
});
