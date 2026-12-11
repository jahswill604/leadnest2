import { NextResponse } from 'next/server';
import { runQueue } from '@/lib/engine/queue';

export const maxDuration = 60;

// Called by the daily cron (chunk 27) with the header: Authorization: Bearer <CRON_SECRET>
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  return NextResponse.json(await runQueue());
}
