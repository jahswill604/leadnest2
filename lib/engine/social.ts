import { detectAction } from './score';
import { staleReason } from './freshness';
import type { ParseResult } from './types';
import type { XPost } from './firecrawl';
import { judgeIntent } from './intent';

// X posts from Firecrawl's x-com posts/search (verified 2026-12-11, note 030): id, username, url, text, created_at.
// Feature 053: more Port Harcourt areas, so a post that names only the area (for example Borokiri) is not thrown out.
const PH = /port\s*-?\s*harcourt|\bPH\b|\bphc\b|rumuokoro|rumuola|rumuomoi|trans[\s-]?amadi|eliozu|\bwoji\b|diobu|peter odili|odili road|ada george|rukpokwu|choba|elelenwo|d[\s-]?line|old\s*gra|rumuigbo|rumuibekwe|rumueme|rumuodara|rumuogba|borokiri|abuloma|ozuoba|\beleme\b|oyigbo|igwuruta|alakahia|elekahia|amadi\s*ama|obio[\s-]?akpor|ogbogoro|rumuepirikom|mgbuoba|\bokuru\b|iriebe/i;
// Feature 069: "PH" also means the Philippines; its sell and buy shorthand and peso prices mark those posts.
const PHILIPPINES = /₱|\bwt[sb]\b|\blf[bs]\b|carousell|shopee|lazada/i;
// Agents, brands and job posts: not real individuals asking (rule 8.8).
const PROMO = /\b(my|our) clients?\b|\bwe (offer|provide|sell|deliver|supply|are (a|an|into))\b|\bnow (available|open|selling)\b|\bavailable (for|at|in)\b|\bcontact us\b|\b(dm|whatsapp|call|message) us\b|\bpromo\b|\bdiscount\b|\bgiveaway\b|\bthis is for you\b|\bfor inspection\b|\bwhatsapp or call\b/i;
// Feature 053: the account's own bio says it sells or lists things (property agents, vendors, "plugs").
const SELLER_BIO = /\b(helping you find|prime propert|property (consultant|marketer|agent|manager)|real ?estate (agent|consultant|marketer|developer)|realtor|vendor|supplier|plug|dm (for|to) (orders?|business|ads|promo)|i sell|we sell|orders? (now|here)|whatsapp (or call )?\+?\d|call (or whatsapp )?\+?\d)/i;
// Feature 069: "I am hiring a photographer" is a buyer; only an employer's job advert is a job post.
const JOB = /\b(we('| a|’)?re hiring|now hiring|we are hiring|hiring[:!]|vacanc(y|ies)|job opening|we are recruiting|apply now)\b/i;
// Feature 049: AI assistants answer people on X (for example @grok); an answer is never a lead.
const BOT = /^(grok|chatgpt|metaai|meta_ai|perplexity_ai|askperplexity|geminiapp|claudeai)$/i;
const BUDGET = /(?:₦|\bN)\s?\d[\d,.]*\s?(?:k|m|million)?(?:\s*(?:-|to)\s*(?:₦|N)?\s?\d[\d,.]*\s?(?:k|m|million)?)?|\bbudget(?: is| of)?\s*:?\s*[^\n.]{1,40}/i;
const PHONE = /(?:\+?234[\s-]?|0)[789][01]\d[\s-]?\d{3}[\s-]?\d{4}/;
// Feature 069: short questions under a seller's post are buyers ("How much?", "Is it still available", "I need this").
export const BUYER_COMMENT =
  /\b(how much|price\s*\?|last price|i (need|want) (it|this|one|some)\b|still available|is (it|this) available|where (are|is) (you|your|una)|your location|location\s*\?|do (you|u) deliver|can (you|u) deliver|how (can|do) i (get|order|book)|send (me )?(your )?(price|number))/i;

/**
 * One X post to a ParsedLead, or a reason it was rejected. Plain code, no AI (rule 21).
 * Feature 068: opts.cityKnown skips the "text names Port Harcourt" check, for a post whose city was already settled by where it was
 * found (an Instagram comment under a Port Harcourt reel). Feature 069: opts.buyerComment lets a short buyer question pass the
 * "clear request" checks; the seller and advert rules still apply and the AI still decides.
 * Feature 078: opts.city is the real city of a post about another state (from cities.ts). It is only used with cityKnown.
 * Without it the city stays Port Harcourt, as before.
 */
export function parseXPost(p: XPost, now: Date, opts: { cityKnown?: boolean; buyerComment?: boolean; city?: string } = {}): ParseResult {
  const no = (reason: string): ParseResult => ({ ok: false, reason });
  const text = p.text.replace(/\s+/g, ' ').trim();
  if (/^RT @/.test(text)) return no('repost');
  if (BOT.test(p.username)) return no('AI or bot account');
  if (JOB.test(text)) return no('job post');
  if (PROMO.test(text)) return no('agent, brand or advert');
  if (p.description && SELLER_BIO.test(p.description)) return no('seller or agent account');
  if (!opts.cityKnown && (!PH.test(text) || PHILIPPINES.test(text))) return no('not Port Harcourt');
  const t = Date.parse(p.created_at);
  if (Number.isNaN(t)) return no('no posted date');
  const postedAt = new Date(t).toISOString();
  const stale = staleReason(postedAt, now);
  if (stale) return no(stale);
  if (!opts.buyerComment && !detectAction(text)) return no('no clear request');
  const intent = judgeIntent(text); // feature 047: a real person asking, not an advert, reply, opinion or meme
  if (!intent.ok && !(opts.buyerComment && /no clear first-person request|points at a picture/.test(intent.reason))) return no(intent.reason);
  if (!/^[A-Za-z0-9_]{1,15}$/.test(p.username)) return no('no poster profile');
  const budgetRaw = text.match(BUDGET)?.[0]?.trim();
  const city = opts.cityKnown && opts.city ? opts.city : 'Port Harcourt';
  return {
    ok: true,
    lead: {
      sourceUrl: p.url,
      category: '',
      city,
      title: text,
      text,
      location: city,
      budget: budgetRaw ?? 'Not found',
      postedAt,
      contact: `https://x.com/${p.username}`, // profile link is enough on X (rule 8.9)
      contactKind: 'profile',
      platform: 'x.com',
    },
  };
}

export const phoneInText = (text: string) => text.match(PHONE)?.[0] ?? null;
