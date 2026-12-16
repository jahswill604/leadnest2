// Feature 116a. The pilot role list (Port Harcourt first) and the 0 to 2 years rule. No database, no network.
// Handoff 127 section 5 and the owner's list: roles are data, edit them here.

export type Level = 'any' | 'junior';
export type Role = {
  id: string;
  niche: string;
  name: string;
  titles: string[]; // alternative titles, searched one at a time
  level: Level; // 'junior' = keep 0 to 2 years only; 'any' = no experience rule
  remote: boolean; // also searched once nationwide as remote
};

export const PILOT_PLACE = { city: 'Port Harcourt', state: 'Rivers', country: 'Nigeria' } as const;

const r = (id: string, niche: string, name: string, level: Level, remote: boolean, titles: string[]): Role => ({ id, niche, name, level, remote, titles });

export const PILOT_ROLES: Role[] = [
  // A. original roles, all levels
  r('accountant', 'Accounting and finance', 'Accountant', 'any', false, ['accounts officer', 'accounting assistant', 'junior accountant']),
  r('customer-service', 'Customer service', 'Customer service representative', 'any', false, ['customer care', 'customer support officer', 'call centre agent']),
  r('driver', 'Drivers and delivery', 'Driver', 'any', false, ['company driver', 'delivery driver', 'personal driver']),
  r('security-guard', 'Security', 'Security guard', 'any', false, ['security officer', 'security supervisor', 'CCTV operator']),
  r('admin-officer', 'Office and administration', 'Administrative officer', 'any', false, ['admin assistant', 'office assistant', 'front desk officer']),
  // B. junior tech roles, 0 to 2 years
  r('data-entry', 'Data and analytics', 'Data entry operator', 'junior', true, ['data entry clerk', 'data entry officer', 'records clerk', 'data capture officer']),
  r('data-analyst', 'Data and analytics', 'Junior data analyst', 'junior', true, ['data analyst intern', 'graduate data analyst', 'reporting analyst', 'Excel SQL analyst']),
  r('bi-analyst', 'Data and analytics', 'Junior BI analyst', 'junior', true, ['Power BI developer', 'Tableau analyst', 'dashboard analyst']),
  r('frontend', 'Software and IT', 'Junior front-end developer', 'junior', true, ['frontend intern', 'React developer', 'HTML CSS JavaScript developer']),
  r('backend', 'Software and IT', 'Junior back-end developer', 'junior', true, ['Node.js developer', 'PHP Laravel developer', 'Python developer', 'backend intern']),
  r('fullstack', 'Software and IT', 'Junior full-stack developer', 'junior', true, ['graduate software developer', 'junior software engineer', 'trainee developer']),
  r('wordpress', 'Software and IT', 'WordPress or no-code developer', 'junior', true, ['WordPress developer', 'Webflow developer', 'website designer']),
  r('mobile', 'Software and IT', 'Junior mobile developer', 'junior', true, ['Flutter developer', 'React Native developer', 'Android developer', 'iOS developer']),
  r('ai-automation', 'Software and IT', 'AI automation specialist', 'junior', true, ['n8n automation', 'Zapier automation', 'Make.com automation', 'workflow automation assistant', 'no-code automation']),
  r('ai-ops', 'Software and IT', 'AI operations or prompt assistant', 'junior', true, ['AI content assistant', 'prompt writer', 'AI trainer', 'data annotator', 'AI tools specialist']),
  r('qa', 'Software and IT', 'Junior QA tester', 'junior', true, ['software tester', 'junior test engineer', 'manual tester']),
  r('it-support', 'Software and IT', 'Junior IT support', 'junior', true, ['helpdesk officer', 'IT support technician', 'desktop support', 'IT intern']),
  r('ui-ux', 'Design and creative', 'Junior UI/UX designer', 'junior', true, ['junior product designer', 'Figma designer', 'web designer']),
  r('virtual-assistant', 'Office and administration', 'Junior virtual assistant', 'junior', true, ['remote assistant', 'admin and data support assistant']),
];

export const roleById = (id: string) => PILOT_ROLES.find((x) => x.id === id) ?? null;

/** What to search for one role: one query per title, Port Harcourt on site, plus one nationwide remote query. */
export function pilotQueries(role: Role, place = PILOT_PLACE): { query: string; remote: boolean }[] {
  const where = `${place.city}, ${place.state}`;
  const names = [role.name, ...role.titles];
  const out = names.map((t) => ({ query: `${t} job vacancy ${where} ${place.country}`, remote: false }));
  if (role.remote) out.push({ query: `remote ${role.name} job hiring ${place.country}`, remote: true });
  return out;
}

// ---- The 0 to 2 years rule ------------------------------------------------
export type Experience = 'junior' | 'above' | 'unclear';

const SENIOR_TITLE = /\b(senior|snr|sr|lead(?! gen)|principal|head of|manager|director|chief|architect)\b/i;
const JUNIOR_TITLE = /\b(junior|jr|entry[- ]level|graduate|trainee|intern(ship)?|apprentice|fresher|associate)\b/i;
const JUNIOR_PAGE = /\b(junior|entry[- ]level|trainee|intern(ship)?|apprentice|fresher|no (prior |previous )?experience( required| needed)?|0\s*(-|–|to)\s*2 years?)\b/i;
// "3+ years", "minimum of 3 years", "1-2 years", "2 to 4 years" when "experience" is close by
const YEARS = /(\d{1,2})\s*(\+)?\s*(?:(?:-|–|to)\s*(\d{1,2}))?\s*\+?\s*years?/gi;

/** Years the page asks for: lowest and highest number it mentions next to the word experience. */
export function yearsAsked(text: string): { min: number; max: number } | null {
  let min = Infinity;
  let max = -Infinity;
  for (const m of text.matchAll(YEARS)) {
    const at = m.index ?? 0;
    const around = text.slice(Math.max(0, at - 50), at + m[0].length + 50).toLowerCase();
    if (!around.includes('experience')) continue;
    const a = Number(m[1]);
    const b = m[3] ? Number(m[3]) : m[2] ? Infinity : a; // "3+" has no upper limit
    min = Math.min(min, a);
    max = Math.max(max, b);
  }
  return min === Infinity ? null : { min, max };
}

/** junior = fits 0 to 2 years. above = asks for more. unclear = the page does not say; the job is kept and flagged. */
export function experienceOf(title: string, page: string): Experience {
  if (SENIOR_TITLE.test(title)) return 'above';
  const asked = yearsAsked(page);
  if (asked) return asked.min >= 3 || asked.max > 2 ? 'above' : 'junior';
  if (JUNIOR_TITLE.test(title) || JUNIOR_PAGE.test(page)) return 'junior';
  return 'unclear';
}

/** Whether a job is kept for a role. 'any' roles keep everything. A junior role drops only jobs that ask for more. */
export function keepForRole(role: Role, exp: Experience): { keep: boolean; flag: string | null } {
  if (role.level === 'any') return { keep: true, flag: null };
  if (exp === 'above') return { keep: false, flag: null };
  return { keep: true, flag: exp === 'unclear' ? 'experience not stated' : null };
}
