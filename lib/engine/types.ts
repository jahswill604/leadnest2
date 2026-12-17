export type Label = 'hot' | 'warm' | 'cold';
export type ContactKind = 'profile' | 'phone';

export interface ParsedLead {
  sourceUrl: string;
  category: string;
  city: string;
  title: string;
  text: string;
  location: string;
  budget: string; // 'Not found' when missing
  postedAt: string; // ISO UTC
  contact: string; // https://x.com/<handle> or a phone number
  contactKind: ContactKind;
  platform?: string; // set for social posts, for example 'x.com'; Market Square leads leave it out
  cityUnknown?: boolean; // feature 133: the post names no city, so city is 'Unknown' (never Port Harcourt)
}

export type ParseResult =
  | { ok: true; lead: ParsedLead }
  | { ok: false; reason: string };

export interface ScoreInput {
  clearAction: boolean;
  urgent: boolean;
  specific: boolean;
  hasBudget: boolean;
  contact: ContactKind | 'none';
  ageDays: number;
}

export interface Decision {
  store: boolean;
  label: Label;
  score: number;
  reason?: string;
}
