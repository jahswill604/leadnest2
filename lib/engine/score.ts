import type { Temp } from "./types";

/** Cold leads below this score are not stored (matches the Supabase read policy). */
export const COLD_MIN_SCORE = 50;
export const HOT_MIN_SCORE = 50;
export const WARM_MIN_SCORE = 45;

const CLEAR = /\b(looking for|need(ed)?|want|wanted|searching|where (can|do|to)|who (sells|does|can|has)|anyone (who|that|selling|know|with)|recommend|hire|hiring a|buy|rent|any good|please help|suggest)/i;
export const URGENT = /\b(urgent(ly)?|asap|today|tonight|immediately|right now|quickly|this (week|weekend)|tomorrow|as soon as)\b/i;

export function ageDays(postedAt: string, now: Date): number {
  return (now.getTime() - Date.parse(postedAt)) / 86_400_000;
}

export function freshnessPoints(age: number): number {
  return age <= 3 ? 20 : age <= 7 ? 15 : age <= 14 ? 8 : 0;
}

export interface ScoreInput {
  title: string;
  budget: string | null;
  contact: "phone" | "profile";
  hasArea: boolean;
  age: number;
}

/** Score 0 to 100 (handoff rule 8.3). Plain code, no AI. */
export function scoreLead(i: ScoreInput): number {
  const action = CLEAR.test(i.title) ? 30 : /\?|\bany\b|someone/i.test(i.title) ? 10 : 0;
  const urgency = URGENT.test(i.title) ? 20 : 0;
  const specific = i.hasArea || i.title.split(/\s+/).length >= 6 ? 15 : 5;
  const budget = i.budget ? 10 : 0;
  const contact = i.contact === "phone" ? 15 : 5;
  return Math.min(100, action + urgency + specific + budget + contact + freshnessPoints(i.age));
}

/** Label by age and score (rule 8.2). */
export function temperature(age: number, score: number): Temp {
  if (age <= 7) return score >= HOT_MIN_SCORE ? "hot" : "warm";
  if (age <= 14) return score >= WARM_MIN_SCORE ? "warm" : "cold";
  return "cold";
}

/** Cold leads need a quality score to be stored. */
export function shouldStore(t: Temp, score: number): boolean {
  return t !== "cold" || score >= COLD_MIN_SCORE;
}
