import { ageInDays, decide, detectAction, detectSpecific, detectUrgency, scoreLead } from './score';
import { fingerprint } from './fingerprint';
import { staleReason } from './freshness';
import { niche } from './niche';
import type { Label, ParsedLead } from './types';

// Row shape of public.leads (columns the engine fills). id and scraped_at are set by the database.
export interface LeadRow {
  source: string;
  source_url: string;
  post_text: string;
  poster: string | null;
  contact: string;
  niche: string;
  area: string;
  city: string;
  budget: string;
  urgency: string | null;
  posted_at: string;
  score: number;
  temperature: Label;
  fingerprint: string;
}

// Neighborhoods are known for Port Harcourt only. Other cities store their city name as the area.
const AREAS = [
  'Old GRA', 'GRA', 'Rumuokoro', 'Rumuola', 'Rumuomoi', 'Trans Amadi', 'Eliozu', 'Woji',
  'Diobu', 'Peter Odili', 'Ada George', 'Rukpokwu', 'Choba', 'Elelenwo', 'D-Line',
];

const findArea = (text: string) =>
  AREAS.find((a) => new RegExp(`\\b${a}\\b`, 'i').test(text));

/** A parsed request page to a `leads` row, or null when it is too weak or too old to store. `windowHours` is only for an engine with its own wider window (084a4). */
export function buildLead(p: ParsedLead, now = new Date(), windowHours?: number): LeadRow | null {
  if (staleReason(p.postedAt, now, windowHours)) return null; // feature 048: from 2026-12-13 only the last 24 hours (unless the engine has its own window)
  const age = ageInDays(p.postedAt, now);
  const city = p.city || 'Port Harcourt';
  const area = city === 'Port Harcourt' ? findArea(`${p.title} ${p.location}`) : undefined;
  const urgent = detectUrgency(p.text);
  const score = scoreLead({
    clearAction: detectAction(p.text),
    urgent,
    specific: detectSpecific(p.text) || !!area,
    hasBudget: p.budget !== 'Not found',
    contact: p.contactKind,
    ageDays: age,
  });
  const d = decide(score, age);
  if (!d.store) return null;
  const handle = p.contactKind === 'profile' ? p.contact.match(/\/([A-Za-z0-9_]+)\/?$/)?.[1] : undefined;
  return {
    source: p.platform ?? (p.contactKind === 'profile' ? 'marketsquare.africa (from X)' : 'marketsquare.africa'),
    source_url: p.sourceUrl,
    post_text: p.text,
    poster: handle ? `@${handle}` : null,
    contact: p.contact,
    niche: niche(p.category, p.text),
    area: area ?? city,
    city,
    budget: p.budget,
    urgency: urgent ? 'Urgent' : null,
    posted_at: p.postedAt,
    score: d.score,
    temperature: d.label,
    fingerprint: fingerprint(p.sourceUrl),
  };
}
