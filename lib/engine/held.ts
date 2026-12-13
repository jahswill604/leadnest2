// Feature 072 (owner, 2026-12-13): nothing found on Market Square or X is thrown away just because the strict rules said no.
// A request that is too old for the 24 hour rule, too weak, a job post, or has no contact goes to the Unclear list (/admin/unclear),
// with the reason, so the owner can open it and decide. Only the 28 day life of a lead still applies (older ones are deleted anyway).
// Clear reposts, bots, adverts and posts that are not about Port Harcourt are still dropped on X: they are noise, not doubt.
//
// NOTE FOR ANY AGENT (2026-12-13 check): reconcileMarketSquare looks for each saved Market Square page by its Market Square link.
// Leads that came from X are stored under their x.com link, so the same post can look "missing" every round. That is NOT a lost lead.
// The database trigger skip_duplicate_lead silently skips an insert when the same text already exists under another link, and
// skip_deleted_lead skips anything the owner deleted. Pages older than 28 days are never kept. So "not found by link" does not mean "not saved".
import { createAdminSupabase } from '@/lib/supabase/admin';
import { fingerprint } from './fingerprint';
import { field, cityName, parsePosted, normalizePhone } from './parse';
import { MAX_AGE_DAYS } from './score';
import type { LeadRow } from './lead';
import type { XPost } from './firecrawl';

export type HeldRow = LeadRow & { intent_status: 'unclear'; intent_reason: string };

const DAY = 86_400_000;
const PHONE = /(?:\+?234[\s-]?|0)[789][01]\d[\s-]?\d{3}[\s-]?\d{4}/;
const X_LINK = /https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status/i;
const CATEGORY_LINE = /^\s*([^\n#·]+?)\s+·\s+([^\n]+?)\s*$/m;
const PH = /port\s*-?\s*harcourt/i;
const JOB = /opportunit|\bhr\b|human resource|recruit|\bjobs?\b|vacanc/i;
// X rejections that are noise, not doubt: these stay rejected.
const X_NOISE = /repost|bot account|AI or bot|job post|agent, brand|advert|seller or agent|not Port Harcourt|no poster profile|no posted date/i;

const within28 = (iso: string, now: Date) => now.getTime() - new Date(iso).getTime() <= MAX_AGE_DAYS * DAY;

/** A Market Square request page as an unclear lead, or null when it has no text, no date, or is older than 28 days. */
export function heldFromMarketPage(url: string, page: string, now: Date, why: string): HeldRow | null {
  const catLine = page.match(CATEGORY_LINE);
  const category = field(page, 'category') || catLine?.[1]?.trim() || '';
  const location = field(page, 'location');
  const cityRaw = PH.test(location) ? 'Port Harcourt' : field(page, 'city') || catLine?.[2]?.trim() || location;
  const city = cityRaw ? cityName(cityRaw) : 'Unknown';
  const postedRaw = field(page, 'posted');
  const postedAt = postedRaw ? parsePosted(postedRaw, now) : null;
  const title = field(page, 'title') || (page.match(/^#\s+(.+)$/m)?.[1] ?? '').trim();
  const detail = field(page, 'description') || field(page, 'details');
  const text = [title, detail].filter(Boolean).join('. ');
  if (!text || !postedAt || !within28(postedAt, now)) return null;

  const fromX = /from\s+x\b/i.test(page);
  const handle = page.match(X_LINK)?.[1];
  const phone = page.match(PHONE)?.[0];
  const reasons = [why];
  if (JOB.test(category) && !/job post/i.test(why)) reasons.push('job post');
  let contact = url; // the Market Square page itself, so the owner can open it
  if (fromX && handle) contact = `https://x.com/${handle}`;
  else if (phone) contact = normalizePhone(phone);
  else reasons.push('no contact on the page');
  const budgetRaw = field(page, 'budget');
  return {
    source: fromX ? 'marketsquare.africa (from X)' : 'marketsquare.africa',
    source_url: url,
    post_text: text,
    poster: fromX && handle ? `@${handle}` : null,
    contact,
    niche: category || 'Other',
    area: city,
    city,
    budget: /^(-+|n\/?a|not (found|stated|specified)|none)?$/i.test(budgetRaw) ? 'Not found' : budgetRaw,
    urgency: null,
    posted_at: postedAt,
    score: 0,
    temperature: 'cold',
    fingerprint: fingerprint(url),
    intent_status: 'unclear',
    intent_reason: `Kept for you to check: ${[...new Set(reasons)].join(', ')}`,
  };
}

/** True when an X rejection is doubt (too old, no clear request, weak) rather than noise. */
export const holdableXReason = (reason: string) => !X_NOISE.test(reason);

/** An X post the rules rejected for doubt, as an unclear lead. Null for noise, a bad username, or a post older than 28 days. */
export function heldFromXPost(p: XPost, now: Date, why: string): HeldRow | null {
  if (!holdableXReason(why)) return null;
  const t = Date.parse(p.created_at);
  if (Number.isNaN(t)) return null;
  const postedAt = new Date(t).toISOString();
  if (!within28(postedAt, now) || !/^[A-Za-z0-9_]{1,15}$/.test(p.username)) return null;
  const text = p.text.replace(/\s+/g, ' ').trim();
  if (!text) return null;
  return {
    source: 'x.com',
    source_url: p.url,
    post_text: text,
    poster: `@${p.username}`,
    contact: `https://x.com/${p.username}`,
    niche: 'Other',
    area: 'Port Harcourt',
    city: 'Port Harcourt',
    budget: 'Not found',
    urgency: null,
    posted_at: postedAt,
    score: 0,
    temperature: 'cold',
    fingerprint: fingerprint(p.url),
    intent_status: 'unclear',
    intent_reason: `Kept for you to check: ${why}`,
  };
}

/**
 * Looks for Market Square pages kept in market_listings that have no lead under their Market Square link, and adds the new ones as unclear.
 * Costs no credits. At most `limit` per call. Returns how many were REALLY added.
 * Pages that are duplicates of a lead stored under another link (the x.com link), or that the owner deleted, are skipped by the database
 * on purpose, and pages older than 28 days or without text or date are not kept. The log line says how many of each.
 */
export async function reconcileMarketSquare(db: ReturnType<typeof createAdminSupabase>, now: Date, say: (m: string) => unknown, limit = 150): Promise<number> {
  const urls: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('market_listings').select('url').like('url', '%/requests/%').range(from, from + 999);
    if (error) throw error;
    urls.push(...(data ?? []).map((r) => r.url as string));
    if (!data || data.length < 1000) break;
  }
  const have = new Set<string>();
  for (const table of ['leads', 'deleted_leads'] as const) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(table).select('source_url').range(from, from + 999);
      if (error) throw error;
      for (const r of data ?? []) have.add(r.source_url as string);
      if (!data || data.length < 1000) break;
    }
  }
  const missing = urls.filter((u) => !have.has(u)).slice(0, limit);
  if (!missing.length) return 0;
  const { data: pages, error } = await db.from('market_listings').select('url, content').in('url', missing);
  if (error) throw error;
  const rows = (pages ?? [])
    .map((p) => heldFromMarketPage(p.url as string, p.content as string, now, 'saved earlier but not listed'))
    .filter((r): r is HeldRow => r !== null);
  let added = 0;
  if (rows.length) {
    // .select() returns only the rows really inserted; rows the database skipped (duplicate text, owner-deleted) are not returned.
    const { data: inserted, error: upErr } = await db.from('leads').upsert(rows, { onConflict: 'source_url', ignoreDuplicates: true }).select('source_url');
    if (upErr) throw upErr;
    added = inserted?.length ?? 0;
  }
  const tooOld = missing.length - rows.length; // older than 28 days, or no text or date on the page
  const skipped = rows.length - added; // already kept under another link (usually x.com) or deleted by the owner
  await say(
    `Market Square check: ${missing.length} saved pages have no lead under their Market Square link. ${added} were new and added to Unclear; ` +
      `${skipped} were already kept under another link or deleted by you, so they were skipped on purpose; ${tooOld} were older than 28 days or had no text or date, so they were not kept.`,
  );
  return added;
}
