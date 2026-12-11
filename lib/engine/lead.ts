import { createHash } from "node:crypto";
import type { LeadRow, ParsedRequest } from "./types";
import { niche } from "./niche";
import { URGENT, ageDays, scoreLead, shouldStore, temperature } from "./score";

const AREAS = ["Old GRA", "GRA", "Rumuokoro", "Rumuola", "Rumuomoi", "Trans Amadi", "Eliozu", "Woji", "Diobu", "Peter Odili", "Ada George", "Rukpokwu", "Choba", "Elelenwo", "D-Line"];

export const fingerprint = (url: string) => createHash("sha256").update(url).digest("hex").slice(0, 32);

/** Parsed request to a leads row, or null when it is too weak to store. */
export function buildLead(r: ParsedRequest, now = new Date()): LeadRow | null {
  const age = ageDays(r.postedAt, now);
  const area = AREAS.find((a) => new RegExp(`\\b${a}\\b`, "i").test(`${r.title} ${r.location}`));
  const score = scoreLead({
    title: r.title, budget: r.budget, contact: r.phone ? "phone" : "profile", hasArea: !!area, age,
  });
  const temp = temperature(age, score);
  if (!shouldStore(temp, score)) return null;
  return {
    source: "marketsquare.africa (from X)",
    source_url: r.sourceUrl,
    post_text: r.title,
    poster: r.handle ? `@${r.handle}` : null,
    contact: r.phone ?? `https://x.com/${r.handle}`,
    niche: niche(r.category, r.title),
    area: area ?? "Port Harcourt",
    city: "Port Harcourt",
    budget: r.budget,
    urgency: URGENT.test(r.title) ? "Urgent" : null,
    posted_at: r.postedAt,
    score, temperature: temp,
    fingerprint: fingerprint(r.sourceUrl),
  };
}
