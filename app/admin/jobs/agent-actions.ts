'use server';

import { requireAdmin } from '@/lib/admin';
import { startJobAgentRun, stopJobAgentRun, type JobSearchInput } from '@/lib/jobs/agent-run';

// Feature 133a. The "Search with agents" button on the job page.
/** Starts one agent run (cap 100, 200 or 300) for the search filled in on the page. */
export async function startJobAgentAction(input: JobSearchInput, cap: number): Promise<string> {
  await requireAdmin();
  return startJobAgentRun(input, cap);
}

/** Stops reading the open agent run. */
export async function stopJobAgentAction(): Promise<string> {
  await requireAdmin();
  return stopJobAgentRun();
}
