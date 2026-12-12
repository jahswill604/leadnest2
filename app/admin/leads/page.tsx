import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { ageInDays, labelFor } from '@/lib/engine/score';
import { NICHES } from '@/lib/site';
import { DeleteLead } from './delete-lead';
import { QualityCheck } from './quality-check';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Leads', robots: { index: false, follow: false } };

type Lead = { id: string; source: string; source_url: string; post_text: string; contact: string; niche: string | null; area: string | null; score: number; posted_at: string };
type Params = { q?: string; niche?: string; temp?: string };
const TEMPS = ['hot', 'warm', 'cold'] as const;
const SHOWN = 100;

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 80);
  const niche = [...NICHES.map((n) => n.name), 'Other'].includes(sp.niche ?? '') ? sp.niche! : '';
  const temp = TEMPS.find((t) => t === sp.temp) ?? '';

  const db = createAdminSupabase();
  let query = db.from('leads').select('id, source, source_url, post_text, contact, niche, area, score, posted_at').order('posted_at', { ascending: false }).limit(400);
  if (niche) query = query.eq('niche', niche);
  if (q) query = query.ilike('post_text', `%${q.replace(/[%_,()]/g, ' ')}%`);
  const [{ data, error }, total, other, blocked] = await Promise.all([
    query,
    db.from('leads').select('id', { count: 'exact', head: true }),
    db.from('leads').select('id', { count: 'exact', head: true }).eq('niche', 'Other'),
    db.from('deleted_leads').select('source_url', { count: 'exact', head: true }),
  ]);
  // Feature 049: the admin total and the number a user sees differ by exactly the leads in category Other,
  // because the sign-up form has no Other category, so no user can pick it.
  const stored = total.count ?? 0;
  const hidden = other.count ?? 0;

  const now = new Date();
  const rows = ((data ?? []) as Lead[])
    .map((l) => ({ ...l, age: ageInDays(l.posted_at, now) }))
    .map((l) => ({ ...l, label: labelFor(l.score, l.age) }))
    .filter((l) => !temp || l.label === temp)
    .slice(0, SHOWN);

  const link = (next: Params) => {
    const merged = { q, niche, temp, ...next };
    const qs = new URLSearchParams(Object.entries(merged).filter(([, v]) => v) as [string, string][]).toString();
    return qs ? `/admin/leads?${qs}` : '/admin/leads';
  };

  return (
    <main className="container adm">
      <h1>Leads</h1>
      <p className="adm-muted">
        {stored} leads stored. {stored - hidden} can be shown to users (a user also only sees the categories they chose). {hidden} are in category Other: the sign-up form has no Other category, so no user can see them. {blocked.count ?? 0} deleted posts are blocked from coming back. Showing the newest {rows.length} that match.
      </p>
      <QualityCheck />

      <form method="get" className="adm-search">
        <input className="adm-input" name="q" defaultValue={q} placeholder="Search the post text" aria-label="Search the post text" />
        {niche && <input type="hidden" name="niche" value={niche} />}
        {temp && <input type="hidden" name="temp" value={temp} />}
        <button className="adm-btn adm-primary">Search</button>
      </form>

      <div className="adm-chips" aria-label="Filter by strength">
        <Link href={link({ temp: '' })} aria-current={!temp ? 'true' : undefined}>All</Link>
        {TEMPS.map((t) => <Link key={t} href={link({ temp: t })} aria-current={temp === t ? 'true' : undefined}>{t[0].toUpperCase() + t.slice(1)}</Link>)}
      </div>
      <div className="adm-chips" aria-label="Filter by category">
        <Link href={link({ niche: '' })} aria-current={!niche ? 'true' : undefined}>All categories</Link>
        {[...NICHES.map((n) => n.name), 'Other'].map((n) => <Link key={n} href={link({ niche: n })} aria-current={niche === n ? 'true' : undefined}>{n}</Link>)}
      </div>

      {error && <div className="adm-card"><p className="adm-error">Could not load leads.</p><p className="adm-muted">{error.message}</p></div>}
      {!error && rows.length === 0 && <div className="adm-card"><p>No leads match.</p></div>}

      {rows.map((l) => (
        <div className="adm-card" key={l.id}>
          <p>
            <span className={`adm-badge adm-${l.label}`}>{l.label}</span>{' '}
            <strong>{l.niche ?? 'Other'}</strong>
            <span className="adm-muted"> / {l.area ?? 'Port Harcourt'} / score {l.score} / {l.age === 0 ? 'today' : `${l.age} day${l.age === 1 ? '' : 's'} old`}{!l.niche || l.niche === 'Other' ? ' / hidden from users (Other)' : ''}</span>
          </p>
          <p className="adm-clip">{l.post_text}</p>
          <p className="adm-muted">Contact: {l.contact} / {l.source}</p>
          <div className="adm-row">
            {/^https?:\/\//.test(l.source_url) && <a className="adm-btn adm-link" href={l.source_url} target="_blank" rel="noreferrer">Open post</a>}
            <DeleteLead id={l.id} />
          </div>
        </div>
      ))}
    </main>
  );
}
