import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { approveAllSearchesAction, approveSearchAction, rejectSearchAction, setNewSearchesAutoAction, unblacklistSearchAction } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'New searches', robots: { index: false, follow: false } };

type Row = {
  id: string;
  url: string;
  phrase: string | null;
  place: string | null;
  platform: string;
  leads_found: number;
  runs: number;
  platforms_searched: number;
  blacklisted_at: string | null;
  blacklist_reason: string | null;
  proposed_at: string | null;
};
const COLS = 'id, url, phrase, place, platform, leads_found, runs, platforms_searched, blacklisted_at, blacklist_reason, proposed_at';
const LIMIT = 100;
const label = (r: Row) => (r.phrase && r.place ? `"${r.phrase}" "${r.place}"` : r.url.replace(/^[a-z-]+:query:/, ''));
const day = (s: string | null) => (s ? new Date(s).toISOString().slice(0, 10) : '');

export default async function SearchesPage() {
  await requireAdmin();
  const db = createAdminSupabase();
  const count = (status: string) => db.from('sources').select('id', { count: 'exact', head: true }).eq('kind', 'query').eq('status', status);
  const [ctl, proposed, black, nWin, nTrial, nProp, nBlack] = await Promise.all([
    db.from('engine_control').select('new_searches_auto').eq('id', 1).single(),
    db.from('sources').select(COLS).eq('kind', 'query').eq('status', 'proposed').order('proposed_at', { ascending: false, nullsFirst: false }).limit(LIMIT),
    db.from('sources').select(COLS).eq('kind', 'query').eq('status', 'blacklisted').order('blacklisted_at', { ascending: false, nullsFirst: false }).limit(LIMIT),
    count('winner'),
    count('trial'),
    count('proposed'),
    count('blacklisted'),
  ]);
  const auto = ctl.data?.new_searches_auto === true;
  const error = ctl.error?.message ?? proposed.error?.message ?? black.error?.message ?? null;
  const waiting = (proposed.data ?? []) as Row[];
  const listed = (black.data ?? []) as Row[];

  return (
    <main className="container adm">
      <h1>New searches</h1>
      <p className="adm-muted">Every day the engine adds 5 new searches, one place each. Winners: {nWin.count ?? 0}. Running as trial: {nTrial.count ?? 0}. Waiting for you: {nProp.count ?? 0}. Blacklisted: {nBlack.count ?? 0}.</p>
      {error && <div className="adm-card"><p className="adm-error">Could not load.</p><p className="adm-muted">{error}</p></div>}

      <div className="adm-card">
        <p><strong>New searches are {auto ? 'Automatic' : 'Manual'}</strong></p>
        <p className="adm-muted">{auto ? 'New searches go straight to trial and run without your review.' : 'New searches wait here until you approve them.'}</p>
        <form action={setNewSearchesAutoAction.bind(null, !auto)}>
          <button className="adm-btn adm-primary">{auto ? 'Switch to Manual' : 'Switch to Automatic (also approves the waiting ones)'}</button>
        </form>
      </div>

      <h2>Waiting for your review</h2>
      {waiting.length > 1 && (
        <form action={approveAllSearchesAction}><button className="adm-btn adm-primary">Approve all {nProp.count ?? waiting.length}</button></form>
      )}
      {!error && waiting.length === 0 && <div className="adm-card"><p>Nothing waiting.</p></div>}
      {waiting.map((r) => (
        <div className="adm-card" key={r.id}>
          <p><strong>{label(r)}</strong><span className="adm-muted"> / proposed {day(r.proposed_at)}</span></p>
          <div className="adm-row">
            <form action={approveSearchAction.bind(null, r.id)}><button className="adm-btn adm-primary">Approve</button></form>
            <form action={rejectSearchAction.bind(null, r.id)}><button className="adm-btn adm-link">Reject</button></form>
          </div>
        </div>
      ))}

      <h2>Blacklisted</h2>
      <p className="adm-muted">Kept, never deleted. A blacklisted search is not run or proposed again. Unblacklist starts its counters again.</p>
      {!error && listed.length === 0 && <div className="adm-card"><p>None yet.</p></div>}
      {listed.map((r) => (
        <div className="adm-card" key={r.id}>
          <p><strong>{label(r)}</strong></p>
          <p className="adm-muted">Platforms searched: {r.platforms_searched} of 5 / runs: {r.runs} / leads: {r.leads_found} / blacklisted {day(r.blacklisted_at)}{r.blacklist_reason ? ` / ${r.blacklist_reason}` : ''}</p>
          <form action={unblacklistSearchAction.bind(null, r.id)}><button className="adm-btn adm-link">Unblacklist</button></form>
        </div>
      ))}
      {nBlack.count && nBlack.count > LIMIT ? <p className="adm-muted">Showing the newest {LIMIT} of {nBlack.count}.</p> : null}
    </main>
  );
}
