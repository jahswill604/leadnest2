import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { poolSummary } from './key-info';

// Feature 046 (replaces 041): the key count sits at the top of /admin. No call to Firecrawl here, so it always shows at once.
// The credits left on each key are on /admin/keys.
export async function KeyStatus() {
  await requireAdmin();
  let summary: Awaited<ReturnType<typeof poolSummary>> | null = null;
  try {
    summary = await poolSummary();
  } catch (e) {
    console.error('key summary failed', e instanceof Error ? e.message : e);
  }
  if (!summary) return <div className="adm-card"><p className="adm-error">Could not read the Firecrawl keys.</p><p><Link href="/admin/keys">Open API keys</Link></p></div>;
  const count = summary.keys.length;
  return (
    <div className="adm-card">
      <p><strong>Firecrawl API keys on Vercel: {count}</strong></p>
      {count === 0 ? (
        <p className="adm-error">No key found. Add FIRECRAWL_API_KEYS in Vercel, then redeploy.</p>
      ) : (
        <p className="adm-muted">{summary.ready} ready to use, {count - summary.ready} used up for now.</p>
      )}
      <p><Link href="/admin/keys">See credits left on each key</Link></p>
    </div>
  );
}
