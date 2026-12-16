// Chunk A. The live feed is read with a normal request, not a server action.
// Server actions from one page run one after another, so a long search step blocked the refresh.
import { auth } from '@clerk/nextjs/server';
import { isAdminId } from '@/lib/admin';
import { readJobActivity } from '@/lib/jobs/activity';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { userId } = await auth();
  if (!isAdminId(userId)) return new Response('Not found', { status: 404 });
  try {
    return Response.json(await readJobActivity(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('job activity failed', e instanceof Error ? e.message : e);
    return Response.json({ error: 'failed' }, { status: 500 });
  }
}
