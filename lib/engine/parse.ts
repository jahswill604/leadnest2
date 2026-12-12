import { ageInDays, MAX_AGE_DAYS } from './score';
import type { ParseResult } from './types';

// Verified against two real Market Square request pages on 2026-12-11 (feature 026):
//   "Fashion & beauty · Lagos"   category and city line, before the heading
//   "# Looking for ..."          the title
//   "LOCATION **Lagos**"         label and bold value, no colon
//   "POSTED **2026-12-10T18:08:00.000Z**"
//   "[View original post on X →](https://x.com/<handle>/status/<id>)"
// The older "LABEL: value" form is still accepted. BUDGET has not been seen on a real page yet.
// Feature 038: every city is kept with its real city name. The feed shows a user only their own city.
const JOB = /opportunit|\bhr\b|human resource|recruit|\bjobs?\b|vacanc/i;
const MISSING = /^(-+|n\/?a|not (found|stated|specified)|none)?$/i;
const PHONE = /(?:\+?234[\s-]?|0)[789][01]\d[\s-]?\d{3}[\s-]?\d{4}/;
const X_LINK = /https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})(?![A-Za-z0-9_])/i;
const CATEGORY_LINE = /^\s*([^\n#·]+?)\s+·\s+([^\n]+?)\s*$/m;
const PH = /port\s*-?\s*harcourt/i;

/** "port harcourt" and "Port-Harcourt" both become "Port Harcourt"; other cities get a capital first letter per word. */
export function cityName(raw: string): string {
  const s = raw.replace(/[*_]+/g, '').trim();
  if (PH.test(s)) return 'Port Harcourt';
  return s.replace(/\b([a-z])/g, (c) => c.toUpperCase());
}

export function field(text: string, label: string): string {
  const lines = text.split(/\r?\n/);
  const re = new RegExp(`^\\W*${label}\\b\\s*(:?)\\s*(.*)$`, 'i');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (!m) continue;
    const val = m[2].replace(/[*_]+/g, '').trim();
    if (m[1] || !val || m[2].startsWith('**')) {
      if (val) return val;
      const next = lines.slice(i + 1).find((l) => l.trim());
      return next ? next.replace(/[*_#]+/g, '').trim() : '';
    }
  }
  return '';
}

export function parsePosted(raw: string, now: Date): string | null {
  const rel = raw.match(/(\d+)\s*(minute|hour|day|week)s?\s+ago/i);
  if (rel) {
    const unit = { minute: 60e3, hour: 3600e3, day: 86400e3, week: 604800e3 }[
      rel[2].toLowerCase() as 'minute' | 'hour' | 'day' | 'week'
    ];
    return new Date(now.getTime() - Number(rel[1]) * unit).toISOString();
  }
  if (/^(today|just now)$/i.test(raw.trim())) return now.toISOString();
  const t = Date.parse(raw);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

export function normalizePhone(raw: string): string {
  const d = raw.replace(/[\s-]/g, '');
  return d.startsWith('+234') ? '0' + d.slice(4) : d.startsWith('234') ? '0' + d.slice(3) : d;
}

export function parseRequestPage(url: string, page: string, now: Date): ParseResult {
  const no = (reason: string): ParseResult => ({ ok: false, reason });
  const catLine = page.match(CATEGORY_LINE);
  const category = field(page, 'category') || catLine?.[1]?.trim() || '';
  if (JOB.test(category)) return no('job post');

  const location = field(page, 'location');
  // A location that mentions Port Harcourt (for example "Rumuola, Port Harcourt") is Port Harcourt.
  const city = cityName(PH.test(location) ? 'Port Harcourt' : field(page, 'city') || catLine?.[2]?.trim() || location);
  if (!city) return no('no city');

  const postedRaw = field(page, 'posted');
  const postedAt = postedRaw ? parsePosted(postedRaw, now) : null;
  if (!postedAt) return no('no posted date');
  if (ageInDays(postedAt, now) > MAX_AGE_DAYS) return no('older than 28 days');

  const title = field(page, 'title') || (page.match(/^#\s+(.+)$/m)?.[1] ?? '').trim();
  const detail = field(page, 'description') || field(page, 'details');
  const text = [title, detail].filter(Boolean).join('. ');
  if (!text) return no('no request text');

  const fromX = /from\s+x\b/i.test(page);
  const handle = page.match(X_LINK)?.[1];
  const phone = page.match(PHONE)?.[0];
  let contact: string;
  let contactKind: 'profile' | 'phone';
  if (fromX && handle) [contact, contactKind] = [`https://x.com/${handle}`, 'profile'];
  else if (phone) [contact, contactKind] = [normalizePhone(phone), 'phone'];
  else return no(fromX ? 'from X but no handle' : 'no contact');

  const budgetRaw = field(page, 'budget');
  const budget = MISSING.test(budgetRaw) ? 'Not found' : budgetRaw;
  return {
    ok: true,
    lead: { sourceUrl: url, category, city, title, text, location, budget, postedAt, contact, contactKind },
  };
}
