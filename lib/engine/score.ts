import type { Decision, Label, ScoreInput } from './types';

// Rules: LeadNest handoff section 8, rules 1 to 3. Pure code, no AI.
export const MAX_AGE_DAYS = 28; // older leads are deleted
export const HOT_LINE = 50; // age 0 to 7 days and score >= 50 is hot
export const WARM_LINE = 45; // below this a lead is cold
export const MIN_COLD_SCORE = 50; // feature 021: cold leads need this to be stored

// Feature 068: also "looking to", "in search of", "can anyone / does anybody", "any good <vendor>", "suggest", "link me", "where to get".
// "no clear request" was the top X rejection (126 posts in 24 hours); the judgeIntent rules in intent.ts still decide if it is a real ask.
const ACTION =
  /\b(looking for|looking to|in search of|in need of|need|needs|wanted?|searching for|where (can|do) i|where to (get|find|buy|rent|hire)|who (sells|can|does|has|offers)|anyone (selling|who|know)|(can|does|is there) (any ?one|anybody|someone|somebody)|any (good |reliable |trusted |affordable )?(vendors?|plugs?|suppliers?|dealers?|mechanics?|plumbers?|electricians?|caterers?|photographers?|designers?|tailors?|barbers?|technicians?|lawyers?|agents?)|recommend|suggest|link me|help me|please help|to buy|buy|hire|rent|repair|fix|price of|how much)\b/i;
const URGENT =
  /\b(urgent|urgently|asap|immediately|today|tonight|right now|as soon as possible|this week|tomorrow)\b/i;

export const detectAction = (text: string) => ACTION.test(text);
export const detectUrgency = (text: string) => URGENT.test(text);
// "Specific" = enough words to name an item or place. Tunable.
export const detectSpecific = (text: string) =>
  text.trim().split(/\s+/).filter(Boolean).length >= 8;

export function ageInDays(postedAt: string, now: Date): number {
  const ms = now.getTime() - new Date(postedAt).getTime();
  return Math.max(0, Math.floor(ms / 86_400_000));
}

export function freshnessPoints(age: number): number {
  if (age <= 3) return 20;
  if (age <= 7) return 15;
  if (age <= 14) return 8;
  return 0;
}

export function scoreLead(i: ScoreInput): number {
  const total =
    (i.clearAction ? 30 : 10) +
    (i.urgent ? 20 : 0) +
    (i.specific ? 15 : 5) +
    (i.hasBudget ? 10 : 0) +
    (i.contact === 'phone' ? 15 : i.contact === 'profile' ? 5 : 0) +
    freshnessPoints(i.ageDays);
  return Math.min(100, total);
}

export function labelFor(score: number, age: number): Label {
  if (age > 14 || score < WARM_LINE) return 'cold';
  if (age <= 7 && score >= HOT_LINE) return 'hot';
  return 'warm';
}

export function decide(score: number, age: number): Decision {
  const label = labelFor(score, age);
  if (age > MAX_AGE_DAYS)
    return { store: false, label, score, reason: 'older than 28 days' };
  if (label === 'cold' && score < MIN_COLD_SCORE)
    return { store: false, label, score, reason: 'low quality cold lead' };
  return { store: true, label, score };
}
