import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ruleCheck } from './business.ts';

const UNCLEAR = [
  'I am looking for a lady around Portharcourt who enjoys receiving oral sex.',
  "I'm looking for a job in portharcourt",
  'Bro, I need gigs for this December. I need to get an apartment before February.',
  'Where can I find thugs to beat up someone who stole from me?',
  'I need a fucking car, port harcourt drivers',
  'I need to really go out in this port Harcourt mehn😭',
  'Looking for a lawyer who can take on pro bono work.',
  'I need 300k to clear off some debts',
];
const CLEAR = [
  'Looking for a mobile videographer in port harcourt for a job this weekend!',
  'Looking for where to buy an itel fan in Port Harcourt.',
  'I need house agents in Woji.',
  'Looking for a self-contained apartment in Port Harcourt.',
  'Who sells Kwankwasiyya caps in Port Harcourt?',
  'Please where can I get parasol in Portharcourt?',
];

test('doubtful posts wait for the owner', () => { for (const t of UNCLEAR) assert.equal(ruleCheck(t).clear, false, t); });
test('clear buying posts are listed', () => { for (const t of CLEAR) assert.equal(ruleCheck(t).clear, true, t); });
