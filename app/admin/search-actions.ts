'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { logEvent } from '@/lib/engine/events';
import { runSearchOnce, setSearchOn } from '@/lib/engine/catchall-switch';

// Feature 084c. The search engine's button and switch. Every action checks the owner again.
export async function runSearchAction(): Promise<string> {
  await requireAdmin();
  const r = await runSearchOnce({ manual: true, budgetMs: 25_000 });
  revalidatePath('/admin');
  if (r.outcome !== 'ran') return r.why;
  const t = r.tally;
  return `${t.searched} searches, ${t.credits} credits: ${t.match} real, ${t.unclear} unclear, ${t.repeats} repeats. ${r.why}`;
}

export async function setSearchAction(on: boolean) {
  await requireAdmin();
  await setSearchOn(on);
  await logEvent('owner_action', `Owner switched the search engine ${on ? 'ON' : 'OFF'}.`);
  revalidatePath('/admin');
}
