'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { scanListed, type ScanResult } from '@/lib/engine/rescan';

export const maxDuration = 60;

/** Feature 059: scan the next small batch of listed leads with Groq. The page calls this again until nothing is left. */
export async function scanListedAction(): Promise<ScanResult> {
  await requireAdmin();
  const r = await scanListed();
  if (r.flagged > 0) {
    revalidatePath('/dashboard', 'layout');
    revalidatePath('/admin', 'layout');
  }
  return r;
}
