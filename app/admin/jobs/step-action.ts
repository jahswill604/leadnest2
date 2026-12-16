'use server';

import { requireAdmin } from '@/lib/admin';
import { runJobStep } from '@/lib/jobs/run';

export async function jobStepAction() {
  await requireAdmin();
  return runJobStep();
}
