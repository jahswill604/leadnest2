// Feature 135a. The registry of job sources (boards, ATS platforms, local places) and the pure helpers that turn it into search queries and agent text.
// No database, no network. Every entry says whether it was checked live (`verified`) or is only from memory (`verified: null`).
export type SourceGroup = 'nigerian' | 'global' | 'ats' | 'local';
export type Source = {
  id: string; name: string; group: SourceGroup;
  domains: string[]; // hosts for `site:` queries; a registrable domain also covers its subdomains (bamboohr.com covers acme.bamboohr.com)
  siteQuery: string; // the `site:` part, or the words to search when the source has no host (local places)
  readable: 'yes' | 'discovery_only'; // discovery_only: the app cannot open these pages (allowedUrl blocks LinkedIn and Indeed); they only help to FIND the vacancy elsewhere
  verified: { on: string; note: string } | null;
};

/** Most searches one niche may spend in one search (about 2 Firecrawl credits per 10 results), general queries included. */
export const SOURCE_QUERY_CAP = 12;
const PARALLEL = 4; // searches sent at the same time, so the step stays inside its time limit

const ON = '2026-12-16';
const live = (note: string) => ({ on: ON, note });
const src = (id: string, name: string, group: SourceGroup, domains: string[], readable: Source['readable'], verified: Source['verified'], siteQuery?: string): Source => ({
  id, name, group, domains, readable, verified, siteQuery: siteQuery ?? domains.map((d) => `site:${d}`).join(' OR '),
});

// NgCareers (ngcareers.com) is left out on purpose: Jobberman bought it in 2020 (Wikipedia, checked 2026-12-16).
export const SOURCES: Source[] = [
  // Nigerian boards
  src('jobberman', 'Jobberman', 'nigerian', ['jobberman.com'], 'yes', live('live Nigerian listing pages, thousands of jobs')),
  src('myjobmag', 'MyJobMag', 'nigerian', ['myjobmag.com'], 'yes', live('live Nigerian vacancy and employer pages')),
  src('jooble-ng', 'Jooble Nigeria', 'nigerian', ['ng.jooble.org'], 'yes', live('live Nigerian vacancy pages; shows "x days ago", so the exact date must come from the employer page')),
  src('fuzu', 'Fuzu', 'nigerian', ['fuzu.com'], 'yes', live('live Nigeria job lists')),
  src('hotnigerianjobs', 'Hot Nigerian Jobs', 'nigerian', ['hotnigerianjobs.com'], 'yes', null),
  src('topnigerianjobs', 'Top Nigerian Jobs', 'nigerian', ['topnigerianjobs.com'], 'yes', null),
  src('careerjet-ng', 'Careerjet Nigeria', 'nigerian', ['careerjet.com.ng'], 'yes', null),
  src('jobzilla', 'Jobzilla', 'nigerian', ['jobzilla.ng'], 'yes', null),
  // Global boards with Nigerian listings
  src('prosple-ng', 'Prosple Nigeria', 'global', ['ng.prosple.com'], 'yes', live('list page gave 10 job links in a real search run')),
  src('glassdoor', 'Glassdoor', 'global', ['glassdoor.com'], 'yes', live('list page gave 10 job links in a real search run; its image files are now blocked')),
  src('wellfound', 'Wellfound', 'global', ['wellfound.com'], 'yes', live('live Nigeria startup and tech jobs')),
  src('bebee', 'BeBee', 'global', ['bebee.com'], 'yes', live('bebee.com/ng is live; job listings on it not yet confirmed')),
  src('bayt', 'Bayt', 'global', ['bayt.com'], 'yes', null),
  src('jobted', 'Jobted', 'global', ['jobted.com'], 'yes', null),
  src('adzuna', 'Adzuna', 'global', ['adzuna.com'], 'yes', null),
  src('talent-ng', 'Talent.com Nigeria', 'global', ['ng.talent.com'], 'yes', null),
  src('indeed-ng', 'Indeed Nigeria', 'global', ['ng.indeed.com'], 'discovery_only', live('live; cannot be opened by the app, discovery only')),
  src('linkedin', 'LinkedIn Jobs', 'global', ['linkedin.com'], 'discovery_only', null),
  // ATS platforms (the career-page systems companies post on)
  src('greenhouse', 'Greenhouse', 'ats', ['job-boards.greenhouse.io', 'boards.greenhouse.io'], 'yes', live('job-boards.greenhouse.io has live Nigeria jobs')),
  src('lever', 'Lever', 'ats', ['jobs.lever.co'], 'yes', live('jobs.lever.co has live Lagos and Nigeria jobs')),
  src('workable', 'Workable', 'ats', ['apply.workable.com'], 'yes', null),
  src('smartrecruiters', 'SmartRecruiters', 'ats', ['jobs.smartrecruiters.com'], 'yes', null),
  src('ashby', 'Ashby', 'ats', ['jobs.ashbyhq.com'], 'yes', null),
  src('bamboohr', 'BambooHR', 'ats', ['bamboohr.com'], 'yes', null),
  src('recruitee', 'Recruitee', 'ats', ['recruitee.com'], 'yes', null),
  src('breezy', 'Breezy HR', 'ats', ['breezy.hr'], 'yes', null),
  src('teamtailor', 'Teamtailor', 'ats', ['teamtailor.com'], 'yes', null),
  src('jazzhr', 'JazzHR', 'ats', ['applytojob.com'], 'yes', null),
  src('jobvite', 'Jobvite', 'ats', ['jobs.jobvite.com'], 'yes', null),
  src('workday', 'Workday', 'ats', ['myworkdayjobs.com'], 'yes', null),
  src('zoho-recruit', 'Zoho Recruit', 'ats', ['zohorecruit.com'], 'yes', null),
  src('freshteam', 'Freshteam', 'ats', ['freshteam.com'], 'yes', null),
  src('personio', 'Personio', 'ats', ['personio.de'], 'yes', null),
  src('rippling', 'Rippling', 'ats', ['ats.rippling.com'], 'yes', null),
  src('pinpoint', 'Pinpoint', 'ats', ['pinpointhq.com'], 'yes', null),
  src('icims', 'iCIMS', 'ats', ['icims.com'], 'yes', null),
  src('taleo', 'Taleo', 'ats', ['taleo.net'], 'yes', null),
  // Local places and public posts
  src('nairaland', 'Nairaland jobs', 'local', ['nairaland.com'], 'yes', null),
  src('facebook', 'Facebook public posts', 'local', ['facebook.com'], 'discovery_only', null),
  src('x', 'X public posts', 'local', ['x.com'], 'discovery_only', null),
  src('company-careers', 'Company, bank, hospital, school, hotel, oil and gas career pages', 'local', [], 'yes', null, 'careers "apply now" company OR bank OR hospital OR school OR hotel'),
  src('agency-portals', 'State, agency and NGO portals', 'local', [], 'yes', null, 'recruitment OR vacancies government OR agency OR NGO'),
];

export const registryCounts = () => ({ total: SOURCES.length, verified: SOURCES.filter((s) => s.verified).length });

const hostsOf = (g: SourceGroup) => SOURCES.filter((s) => s.group === g && s.readable === 'yes').flatMap((s) => s.domains);
const chunk = <T>(a: T[], n: number): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
// Different niches start at different hosts, so one sweep over 27 niches does not hit the same few sources every time.
const turn = <T>(a: T[], by: string): T[] => {
  if (!a.length) return a;
  const k = [...by].reduce((x, c) => x + c.charCodeAt(0), 0) % a.length;
  return [...a.slice(k), ...a.slice(0, k)];
};

/** Queries that name sources: `<niche> job <city> <country> (site:a OR site:b ...)`. Groups take turns, so a small limit still reaches every group.
 *  Discovery-only sources (LinkedIn, Indeed, Facebook, X) get no query here: the app drops their links, so the search would be paid for and thrown away. */
export function sourceQueries(niche: string, place: string, o: { remote?: boolean; limit?: number } = {}): string[] {
  const limit = Math.max(0, o.limit ?? SOURCE_QUERY_CAP);
  const parts = place.split(',').map((x) => x.trim()).filter(Boolean);
  const short = [...new Set([parts[0], parts[parts.length - 1]].filter((x): x is string => !!x))].join(' ');
  const sites = (g: SourceGroup, size: number) => chunk(hostsOf(g), size).map((h) => `${niche} job ${short} (${h.map((d) => `site:${d}`).join(' OR ')})`);
  const local = [
    ...sites('local', 3),
    ...SOURCES.filter((s) => s.group === 'local' && s.readable === 'yes' && !s.domains.length).map((s) => `${niche} ${place} ${s.siteQuery}`),
    ...(o.remote ? [`remote ${niche} job hiring ${place}`] : []),
  ];
  const lists = [sites('nigerian', 3), sites('global', 3), sites('ats', 4), local].map((l) => turn(l, niche));
  const out: string[] = [];
  for (let i = 0; out.length < limit && lists.some((l) => i < l.length); i++) {
    for (const l of lists) if (i < l.length && out.length < limit && !out.includes(l[i]!)) out.push(l[i]!);
  }
  return out;
}

/** How many searches go in a batch (the run sends them in parallel). */
export const SEARCH_BATCH = PARALLEL;

const names = (g: SourceGroup, readable: Source['readable'] = 'yes') => SOURCES.filter((s) => s.group === g && s.readable === readable && s.domains.length).map((s) => `${s.name} (${s.domains[0]})`).join(', ');

/** The WHERE TO LOOK text of the agent brief, built from the registry. */
export function whereToLook(): string {
  const ats = SOURCES.filter((s) => s.group === 'ats').flatMap((s) => s.domains).join(', ');
  const discovery = SOURCES.filter((s) => s.readable === 'discovery_only' && s.domains.length).map((s) => s.name).join(', ');
  return [
    'WHERE TO LOOK (cover every kind):',
    `(1) Nigerian job boards: ${names('nigerian')}.`,
    `(2) Other boards with Nigerian listings: ${names('global')}.`,
    `(3) Company career-page systems (ATS). Run searches like site:jobs.lever.co <role> <place> on these hosts: ${ats}.`,
    '(4) The careers pages of companies, banks, hospitals, schools, hotels, oil and gas firms and NGOs in the place; government and agency portals; Nairaland jobs sections; and general web search.',
    `(5) Discovery only (${discovery}, public Facebook and X posts): use them to learn that a vacancy exists, then find the SAME vacancy on the employer's own site or an ATS page and return that page, never the discovery link.`,
    "When you find a vacancy on a job board, open the employer's own website to read the real company name and its phone number.",
  ].join(' ');
}
