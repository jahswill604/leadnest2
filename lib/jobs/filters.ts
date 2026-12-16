// Feature 116b. The manual search filters: job level and job type. No database, no network.
import { experienceOf, type Experience } from './pilot-roles';

export const LEVELS = ['any', 'junior', 'senior'] as const;
export const JOB_TYPES = ['any', 'full_time', 'part_time', 'contract', 'internship'] as const;
export type JobLevel = (typeof LEVELS)[number];
export type JobType = (typeof JOB_TYPES)[number];
export type FoundType = Exclude<JobType, 'any'>;

export const LEVEL_LABEL: Record<JobLevel, string> = { any: 'Any level', junior: 'Junior', senior: 'Senior' };
export const TYPE_LABEL: Record<JobType, string> = { any: 'Any type', full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship' };

export const readLevel = (v: unknown): JobLevel => (LEVELS as readonly unknown[]).includes(v) ? (v as JobLevel) : 'any';
export const readType = (v: unknown): JobType => (JOB_TYPES as readonly unknown[]).includes(v) ? (v as JobType) : 'any';

/** What the AI read from the page, as one of the four types, or null when the page does not say. */
export function readFoundType(v: unknown): FoundType | null {
  const s = typeof v === 'string' ? v.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '') : '';
  return (['full_time', 'part_time', 'contract', 'internship'] as const).find((t) => t === s) ?? null;
}

/** Extra words for the search queries. Nothing for "any". */
export function filterWords(level: JobLevel, type: JobType): string {
  const l = level === 'junior' ? 'junior entry level' : level === 'senior' ? 'senior' : '';
  const t = type === 'full_time' ? 'full time' : type === 'part_time' ? 'part time' : type === 'contract' ? 'contract' : type === 'internship' ? 'internship' : '';
  return [l, t].filter(Boolean).join(' ');
}

/** Level: junior keeps junior and unclear, drops senior titles. Senior keeps senior titles and unclear, drops jobs that say junior. */
export function levelVerdict(want: JobLevel, exp: Experience): { keep: boolean; reason: string | null; flag: string | null } {
  if (want === 'any') return { keep: true, reason: null, flag: null };
  if (want === 'junior') return exp === 'above' ? { keep: false, reason: 'senior role, you asked for junior', flag: null } : { keep: true, reason: null, flag: exp === 'unclear' ? 'level not stated' : null };
  return exp === 'junior' ? { keep: false, reason: 'junior role, you asked for senior', flag: null } : { keep: true, reason: null, flag: exp === 'unclear' ? 'level not stated' : null };
}

/** Type: a page that names a different type is dropped; a page that does not say is kept and flagged. */
export function typeVerdict(want: JobType, found: FoundType | null): { keep: boolean; reason: string | null; flag: string | null } {
  if (want === 'any') return { keep: true, reason: null, flag: null };
  if (!found) return { keep: true, reason: null, flag: 'job type not stated' };
  return found === want ? { keep: true, reason: null, flag: null } : { keep: false, reason: `${TYPE_LABEL[found].toLowerCase()}, you asked for ${TYPE_LABEL[want].toLowerCase()}`, flag: null };
}

export { experienceOf };
