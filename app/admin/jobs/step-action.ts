'use server';

import { requireAdmin } from '@/lib/admin';
import { runJobStep } from '@/lib/jobs/run';
import { runJobAgentStep } from '@/lib/jobs/agent-run';

/** One step of the job driver: first the agent run (if one is open), then the normal search. Feature 133a. */
export async function jobStepAction() {
  await requireAdmin();
  const agent = await runJobAgentStep();
  if (agent.outcome === 'saving') return 'more' as const;
  const web = await runJobStep();
  const waiting = agent.outcome === 'waiting' || agent.outcome === 'started';
  return web === 'idle' && waiting ? ('wait' as const) : web;
}
