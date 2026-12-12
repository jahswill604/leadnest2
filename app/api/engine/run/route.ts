import { NextResponse } from 'next/server';
import { autoTick } from '@/lib/engine/research';

export const maxDuration = 60;

// A ping from the GitHub Actions schedule (.github/workflows/engine-run.yml), header: Authorization: Bearer <ENGINE_TRIGGER_SECRET>.
// The older CRON_SECRET is accepted too. In Manual mode (the default) this does nothing; in Automatic mode it starts one
// research every 24 hours and carries it on one step per ping. The daily credit budget (feature 034) limits every step.
export async function GET(req: Request) {
  const secrets = [process.env.ENGINE_TRIGGER_SECRET, process.env.CRON_SECRET].filter((s): s is string => !!s);
  const sent = req.headers.get('authorization');
  if (!secrets.length || !sent || !secrets.some((s) => sent === `Bearer ${s}`)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  return NextResponse.json(await autoTick());
}
