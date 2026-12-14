import { NextResponse, after } from 'next/server';
import { autoTick, runOneStep, researchState } from '@/lib/engine/research';
import { cycleTick } from '@/lib/engine/x-cycle';
import { runSearchOnce } from '@/lib/engine/catchall-switch';
import { runAgentOnce } from '@/lib/engine/agent-switch';

export const maxDuration = 60; // covers the background step that runs after the answer

// Header: Authorization: Bearer <ENGINE_TRIGGER_SECRET> (the older CRON_SECRET is accepted too).
// Two callers:
//  - the GitHub Actions heartbeat (every 30 minutes, no query): in Manual mode it does nothing unless a research is open;
//    in Automatic mode it also starts one research every 24 hours;
//  - the Supabase minute timer (?chain=1, feature 075): runs ONE step of the open research. The database only calls
//    while a research is open and the engine is not paused. The app never calls itself (that gave Vercel 508 errors).
// Both answer 202 at once and do the step in the background, so a caller never waits for a whole step.
export async function GET(req: Request) {
  const secrets = [process.env.ENGINE_TRIGGER_SECRET, process.env.CRON_SECRET].filter((s): s is string => !!s);
  const sent = req.headers.get('authorization');
  if (!secrets.length || !sent || !secrets.some((s) => sent === `Bearer ${s}`)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const url = new URL(req.url);
  if (url.searchParams.get('chain') === '1') {
    after(async () => {
      await runOneStep();
    });
    // Feature 085: an open research also carries the web search on, one short step at a time.
    after(async () => {
      await runSearchOnce({ budgetMs: 20_000 });
    });
    // Feature 084d: the minute timer only WATCHES an open agent run and saves its results. It never starts one (a start spends credits).
    after(async () => {
      await runAgentOnce({ start: false });
    });
    return NextResponse.json({ accepted: true }, { status: 202 });
  }
  // Feature 060: the weekly X query cycle advances on the heartbeat (one small step), whatever the research mode is.
  after(async () => {
    await cycleTick();
  });
  // Feature 085: with Automatic ON, each heartbeat also runs one short web search step.
  after(async () => {
    if ((await researchState()).auto_mode) await runSearchOnce({ budgetMs: 20_000 });
  });
  // Feature 084d: with Automatic ON, the heartbeat also starts an agent run (4 hours after the last one ended) or carries the open one on.
  // Feature 091: with Automatic OFF it still WATCHES an open run and saves its results (it never starts one), so a run the owner started is never left unread
  // when the minute timer is off (the timer only calls while a research is open).
  after(async () => {
    const auto = (await researchState()).auto_mode;
    await runAgentOnce(auto ? {} : { start: false });
  });
  const tick = await autoTick();
  if (!tick.ran) return NextResponse.json(tick);
  after(async () => {
    await runOneStep();
  });
  return NextResponse.json({ ...tick, accepted: true }, { status: 202 });
}
