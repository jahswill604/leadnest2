import { requireAdmin } from '@/lib/admin';
import { poolSummary, checkCredits } from '../key-info';
import { clearKeySpentAction } from '../more-actions';
import { when } from '../fmt';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'API keys', robots: { index: false, follow: false } };

export default async function KeysPage() {
  await requireAdmin();
  const { keys, ready } = await poolSummary();
  const credits = await Promise.all(keys.map((k) => checkCredits(k.slot)));
  const total = credits.reduce<number>((n, c) => n + (c.remaining ?? 0), 0);
  const unchecked = credits.filter((c) => c.remaining === null).length;

  return (
    <main className="container adm">
      <h1>API keys</h1>
      <div className="adm-card">
        <p><strong>Firecrawl keys on Vercel: {keys.length}</strong></p>
        <p className="adm-muted">{ready} ready to use, {keys.length - ready} used up for now.</p>
        <p>Credits left on the keys that answered: <strong>{total}</strong></p>
        {unchecked > 0 && <p className="adm-error">{unchecked} key(s) could not be checked just now. Reload to try again.</p>}
        <p className="adm-muted">Keys from the same Firecrawl account share credits, so the total can count them twice. Checking costs no credits.</p>
      </div>

      {keys.length === 0 && (
        <div className="adm-card"><p className="adm-error">No key found.</p><p className="adm-muted">Add FIRECRAWL_API_KEYS (or FIRECRAWL_API_KEYS_EXTRA) in Vercel, then redeploy.</p></div>
      )}

      {keys.map((k, i) => (
        <div className="adm-card" key={k.fp}>
          <p><strong>Key {k.slot + 1}</strong> <span className="adm-muted">(id {k.fp})</span></p>
          <p className={k.ready ? 'adm-good' : 'adm-error'}>{k.ready ? 'Ready to use' : `Used up ${when(k.spentAt)}. Tried again after 24 hours.`}</p>
          <p>{credits[i].remaining === null ? <span className="adm-error">Credits left: could not check</span> : <>Credits left: <strong>{credits[i].remaining}</strong></>}</p>
          {credits[i].periodEnd && <p className="adm-muted">Resets {when(credits[i].periodEnd)}</p>}
          {k.spentAt && (
            <form action={clearKeySpentAction.bind(null, k.fp)}><button className="adm-btn">Mark ready again</button></form>
          )}
        </div>
      ))}

      <h2>Add or remove a key</h2>
      <div className="adm-card">
        <p>Keys live only in Vercel, never in the app. To change them:</p>
        <ol className="adm-steps">
          <li>Vercel, your project, Settings, Environment Variables.</li>
          <li>Edit FIRECRAWL_API_KEYS_EXTRA to add more keys on top of the main list (one line, separated by commas). FIRECRAWL_API_KEYS and FIRECRAWL_API_KEY keep working as before.</li>
          <li>Save, then Redeploy. The count here updates after the new deploy is live.</li>
        </ol>
      </div>
    </main>
  );
}
