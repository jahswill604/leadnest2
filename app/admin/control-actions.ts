'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { setPaused, stopAll } from '@/lib/engine/control';
import { logEvent } from '@/lib/engine/events';
import { logActivity } from '@/lib/engine/activity';
import { beginResearch, endResearch, researchState, setAutoMode } from '@/lib/engine/research';
import { runSearchOnce } from '@/lib/engine/catchall-switch';
import { runAgentOnce } from '@/lib/engine/agent-switch';
import { budgetLeft } from '@/lib/engine/budget';

// Feature 085. The owner's three controls: Find leads now, Stop, Automatic.
// Feature 084d: the press also starts one Firecrawl agent run (default cap 100 credits) when none is working. The minute timer then watches it and saves its leads.
// 084d4: the agent starts FIRST (it is only a quick start call), then the web search. Before, the web search ran first and the action could be cut off before the agent started.
/** One press starts everything: un-pauses, opens a research (Market Square and X, run by the minute timer), starts an agent run and runs a web search step now. */
export async function findLeadsAction(): Promise<string> {
  await requireAdmin();
  await setPaused(false, null);
  const s = await researchState();
  if (!s.research_active) await beginResearch();
  await logEvent('owner_action', 'Owner pressed Find leads now.');
  const b = await budgetLeft().catch(() => null);
  const over = !!b && b.spent.websites + b.spent.social >= b.allowance;
  await logActivity('research', over ? `Started by you. Market Square and X wait: today's credits are used up (${b!.spent.websites + b!.spent.social} of ${b!.allowance}).` : 'Started by you. Market Square and X begin within a minute.');
  let agent = '';
  try {
    const a = await runAgentOnce({ manual: true });
    agent = `Agent: ${a.why}`;
  } catch (e) {
    console.error('agent start failed', e);
    agent = `Agent had an error: ${e instanceof Error ? e.message.slice(0, 160) : 'see the live activity'}.`;
    await logActivity('research', `Agent: could not start (${e instanceof Error ? e.message : String(e)}).`);
  }
  let web = '';
  try {
    const r = await runSearchOnce({ manual: true, budgetMs: 20_000 });
    web = r.outcome === 'ran' ? `Web search: ${r.tally.match} new leads, ${r.tally.unclear} for you to check.` : `Web search: ${r.why}`;
  } catch (e) {
    console.error('web search failed', e);
    web = 'Web search had an error. See the live activity.';
  }
  revalidatePath('/admin');
  return over ? `${agent} ${web} Market Square and X wait until tomorrow (credits used up). You can lock your phone.` : `${agent} ${web} Market Square and X carry on by themselves. You can lock your phone.`;
}

export async function stopEverythingAction() {
  await requireAdmin();
  await stopAll('Stopped by you.');
  await endResearch('Stopped by you.');
  await logEvent('owner_action', 'Owner pressed Stop.');
  revalidatePath('/admin');
}

export async function setAutomaticAction(on: boolean) {
  await requireAdmin();
  await setAutoMode(on);
  await logEvent('owner_action', `Owner switched Automatic ${on ? 'ON' : 'OFF'}.`);
  revalidatePath('/admin');
}
