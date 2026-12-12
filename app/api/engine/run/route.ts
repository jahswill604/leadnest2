import { NextResponse } from 'next/server';
import { runQueue } from '@/lib/engine/queue';

export const maxDuration = 60;

// Called by the GitHub Actions schedule (.github/workflows/engine-run.yml) with the header:
// Authorization: Bearer <ENGINE_TRIGGER_SECRET>. The older CRON_SECRET is accepted too.
// The daily credit budget (feature 034) decides how much each call may do, so calling often is safe.
export async function GET(req: Request) {
  const secrets = [process.env.ENGINE_TRIGGER_SECRET, process.env.CRON_SECRET].filter((s): s is string => !!s);
  const sent = req.headers.get('authorization');
  if (!secrets.length || !sent || !secrets.some((s) => sent === `Bearer ${s}`)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  return NextResponse.json(await runQueue());
}
