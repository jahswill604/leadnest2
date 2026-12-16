// Feature 114. The job niches and the admin search form. No database, no network.
import { readLevel, readType, type JobLevel, type JobType } from './filters';

export const JOB_NICHES = [
  'Software and IT', 'Data and analytics', 'Design and creative', 'Marketing and communications', 'Sales and business development',
  'Customer service', 'Office and administration', 'Human resources', 'Accounting and finance', 'Banking and insurance',
  'Healthcare and pharmacy', 'Education and training', 'Engineering', 'Oil, gas and energy', 'Construction and real estate',
  'Manufacturing and production', 'Logistics and transport', 'Drivers and delivery', 'Hospitality and food', 'Retail',
  'Security', 'Cleaning and domestic work', 'Skilled trades', 'Agriculture', 'Legal', 'NGO and development', 'Media and entertainment',
];

export type JobSearch = { niche_focus: string | null; country: string; state: string | null; city: string | null; include_remote: boolean; level: JobLevel; job_type: JobType };

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 60) : '');

export function readJobSearch(input: { niche?: unknown; country?: unknown; state?: unknown; city?: unknown; remote?: unknown; level?: unknown; jobType?: unknown }): JobSearch | null {
  const country = clean(input.country);
  if (!country) return null;
  return { niche_focus: clean(input.niche) || null, country, state: clean(input.state) || null, city: clean(input.city) || null, include_remote: input.remote === true, level: readLevel(input.level), job_type: readType(input.jobType) };
}

/** Blank focus searches every niche; a focus searches only that one. */
export const nichesFor = (s: JobSearch) => (s.niche_focus ? [s.niche_focus] : [...JOB_NICHES]);
