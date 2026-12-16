// Feature 115. Decides what happens to one job page. The AI reads, this code decides. No database, no network.
export type Read = {
  single_job?: unknown; job_links?: unknown; title?: unknown; employer_name?: unknown; posted_by?: unknown; employer_type?: unknown;
  date_text?: unknown; posted_on?: unknown; open?: unknown; location_match?: unknown; country?: unknown; state?: unknown; city?: unknown;
  is_remote?: unknown; job_type?: unknown; apply_url?: unknown; description?: unknown; responsibilities?: unknown; requirements?: unknown;
};
export type Verdict = { status: 'live' | 'review' | 'skip'; reason: string };

export const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
export const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => text(x, 300)).filter(Boolean).slice(0, 20) : []);
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** True when the words really are on the page, so the AI cannot make them up. */
export const onPage = (page: string, words: string) => flat(words).length > 1 && ` ${flat(page)} `.includes(` ${flat(words)} `);

export function judge(r: Read, page: string, today: Date): Verdict {
  const skip = (reason: string): Verdict => ({ status: 'skip', reason });
  if (r.single_job !== true) return skip('not one job page');
  if (!text(r.title)) return skip('no job title');
  if (r.open === false) return skip('closed to applications');
  const posted = text(r.posted_on, 10);
  const at = /^\d{4}-\d{2}-\d{2}$/.test(posted) ? Date.parse(`${posted}T00:00:00Z`) : NaN;
  if (Number.isNaN(at) || !onPage(page, text(r.date_text, 80))) return skip('no posting date on the page');
  const days = Math.floor((Date.parse(`${today.toISOString().slice(0, 10)}T00:00:00Z`) - at) / 86_400_000);
  if (days < 0 || days > 14) return skip(days < 0 ? 'date is in the future' : `posted ${days} days ago`);
  if (r.location_match === 'no') return skip('wrong location');
  const employer = text(r.employer_name);
  if (r.employer_type === 'consultancy') return skip('consultancy, no real employer named');
  if (!employer || !onPage(page, employer) || r.employer_type !== 'employer') return { status: 'review', reason: 'employer not confirmed' };
  if (r.location_match !== 'yes') return { status: 'review', reason: 'location not clear' };
  return { status: 'live', reason: 'recent, open, named employer' };
}

export function queriesFor(niche: string, place: string, focused: boolean, remote: boolean) {
  const q = [`${niche} job vacancy ${place} apply`, `${niche} careers hiring now ${place}`];
  if (focused) q.push(`${niche} officer OR assistant OR manager vacancy ${place}`, `"we are hiring" ${niche} ${place}`, `${niche} job openings ${place} this week`);
  if (remote) q.push(`remote ${niche} job hiring ${place}`);
  return q;
}

/** Images, styles, scripts and fonts are never job pages. Firecrawl answers 500 on them and the credits are wasted. */
const STATIC_FILE = /\.(svg|png|jpe?g|gif|webp|avif|ico|bmp|css|js|mjs|map|woff2?|ttf|otf|eot|mp[34]|webm)$/i;
export const isStaticFile = (u: string) => STATIC_FILE.test(u.split(/[?#]/)[0]);

/** An index.htm or index.html page (for example glassdoor.com/Job/index.htm) is a site entry page, never one job. Costs an AI call for nothing. */
export const isIndexPage = (u: string) => /\/index\.html?$/i.test(u.split(/[?#]/)[0]);

/** LinkedIn and Indeed restrict scraping, so their pages are not opened. Static files and index pages are never opened either. */
export const allowedUrl = (u: string) => /^https?:\/\//.test(u) && !/(^|\.|\/\/)(linkedin|indeed)\.[a-z.]+(\/|$)/i.test(u) && !isStaticFile(u) && !isIndexPage(u);
