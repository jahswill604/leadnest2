// Feature 063: one post from another platform (or one text block from a website) to a ParsedLead.
// It reuses the X rules (Port Harcourt, adverts, jobs, intent, freshness) by running the text through parseXPost.
// Feature 068: an Instagram comment under a Port Harcourt reel already has its city (cityKnown), and the reel it answers is added as context.
// Feature 079a (owner): every source accepts a post that names any known Nigerian city (anyCity); screenLead then settles the city.
import { postedFromUrl } from './url-date';
import { parseXPost, phoneInText, BUYER_COMMENT } from './social';
import type { ParseResult } from './types';
import type { OtherPost, Platform } from './other-search';

const SITE: Record<Platform, string> = { reddit: 'reddit.com', instagram: 'instagram.com', tiktok: 'tiktok.com', facebook: 'facebook.com' };
// Facebook, Instagram and TikTok profiles can be messaged, so a profile link is a contact (like X). Reddit needs a phone number.
const PHONE_REQUIRED: Record<Platform, boolean> = { reddit: true, instagram: false, tiktok: false, facebook: false };

export function parseOtherPost(platform: Platform, p: OtherPost, now: Date): ParseResult {
  if (!p.postedAt) return { ok: false, reason: 'no posted date' };
  // cityKnown marks a comment; only there can a short buyer question count (feature 069).
  const buyerComment = !!p.cityKnown && BUYER_COMMENT.test(p.text);
  const r = parseXPost({ id: p.url, username: 'poster', url: p.url, text: p.text, created_at: p.postedAt }, now, { cityKnown: p.cityKnown, buyerComment, anyCity: true });
  if (!r.ok) return r;
  const withNote = p.context ? { ...r.lead, text: `${r.lead.text} (${p.context})`, title: `${r.lead.title} (${p.context})` } : r.lead;
  if (PHONE_REQUIRED[platform]) {
    const phone = phoneInText(withNote.text);
    return phone ? { ok: true, lead: { ...withNote, platform: SITE[platform], contact: phone, contactKind: 'phone' } } : { ok: false, reason: 'no phone number' };
  }
  if (!p.profile) return { ok: false, reason: 'no poster profile' };
  return { ok: true, lead: { ...withNote, platform: SITE[platform], contact: p.profile, contactKind: 'profile' } };
}

/**
 * A text block from a public website page. Needs a phone number. The date is read from the address when it holds one (084c); otherwise the day it was found is used.
 * Build fix: 069 had dropped the `domain` argument, but sites.ts and other-parse.test.ts still pass it (every Vercel build since 069 failed
 * with "Expected 3 arguments, but got 4"). The four-argument form is restored; the phone is checked on the raw text first (069).
 */
export function parseSiteBlock(domain: string, url: string, text: string, now: Date): ParseResult {
  const phone = phoneInText(text);
  if (!phone) return { ok: false, reason: 'no phone number' };
  const r = parseXPost({ id: url, username: 'poster', url, text, created_at: (postedFromUrl(url, now) ?? now).toISOString() }, now, { anyCity: true });
  if (!r.ok) return r;
  return { ok: true, lead: { ...r.lead, platform: domain, contact: phone, contactKind: 'phone' } };
}
