import { NextResponse, after } from 'next/server';
import { autoTick, runOneStep } from '@/lib/engine/research';
import { cycleTick } from '@/lib/engine/x-cycle';
import { dailyAdd } from '@/lib/engine/daily-add';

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
    return NextResponse.json({ accepted: true }, { status: 202 });
  }
  // Feature 060: the weekly X query cycle advances on the heartbeat (one small step), whatever the research mode is.
  after(async () => {
    await cycleTick();
  });
  // Feature 076 part 2: the daily batch of 5 new searches. It checks the clock itself (one batch per 20 hours), so the 30 minute heartbeat is safe.
  after(async () => {
    await dailyAdd();
  });
  const tick = await autoTick();
  if (!tick.ran) return NextResponse.json(tick);
  after(async () => {
    await runOneStep();
  });
  return NextResponse.json({ ...tick, accepted: true }, { status: 202 });
}
