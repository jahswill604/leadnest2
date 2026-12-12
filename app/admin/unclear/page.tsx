import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { countUnscanned } from '@/lib/engine/rescan';
import { DeleteLead } from '../leads/delete-lead';
import { approveUnclearAction } from './actions';
import { ScanButton } from './scan-button';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // the scan runs as a server action of this page
export const metadata = { title: 'Unclear intent', robots: { index: false, follow: false } };

type Row = { id: string; source_url: string; post_text: string; city: string | null; niche: string | null; intent_reason: string | null };

export default async function UnclearPage() {
  await requireAdmin();
  const [{ data, count, error }, left] = await Promise.all([
    createAdminSupabase()
      .from('leads')
      .select('id, source_url, post_text, city, niche, intent_reason', { count: 'exact' })
      .eq('intent_status', 'unclear')
      .order('posted_at', { ascending: false })
      .limit(200),
    countUnscanned(),
  ]);
  const rows = (data ?? []) as Row[];

  return (
    <main className="container adm">
      <h1>Unclear intent</h1>
      <p className="adm-muted">{count ?? 0} posts waiting for you. Users cannot see them. Tap List it to show one, or Delete to block it for good.</p>
      <ScanButton left={left} />
      {error && <div className="adm-card"><p className="adm-error">Could not load the list.</p><p className="adm-muted">{error.message}</p></div>}
      {!error && rows.length === 0 && <div className="adm-card"><p>Nothing to review.</p></div>}
      {rows.map((l) => (
        <div className="adm-card" key={l.id}>
          <p>
            <strong>{l.intent_reason ?? 'Not sure'}</strong>
            <span className="adm-muted"> / {l.city ?? 'Unknown city'} / {l.niche ?? 'No category'}{l.intent_reason?.startsWith('AI:') ? ' / checked by AI' : ''}</span>
          </p>
          <p>{l.post_text}</p>
          <div className="adm-row">
            <form action={approveUnclearAction.bind(null, l.id)}><button className="adm-btn adm-primary">List it</button></form>
            {/^https?:\/\//.test(l.source_url) && <a className="adm-btn adm-link" href={l.source_url} target="_blank" rel="noreferrer">Open post</a>}
            <DeleteLead id={l.id} />
          </div>
        </div>
      ))}
    </main>
  );
}
