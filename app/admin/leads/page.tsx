import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { ageInDays, labelFor } from '@/lib/engine/score';
import { NICHES } from '@/lib/site';
import { DeleteLead } from './delete-lead';
import { QualityCheck } from './quality-check';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Leads', robots: { index: false, follow: false } };

type Lead = { id: string; source: string; source_url: string; post_text: string; contact: string; niche: string | null; area: string | null; city: string | null; score: number; posted_at: string };
type Params = { q?: string; niche?: string; temp?: string; city?: string };
const TEMPS = ['hot', 'warm', 'cold'] as const;
const SHOWN = 100;
const HOME_CITY = 'Port Harcourt'; // the only city users see for now (dashboard feed, feature 038)
const MAX_CITY_CHIPS = 8;

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 80);
  const niche = [...NICHES.map((n) => n.name), 'Other'].includes(sp.niche ?? '') ? sp.niche! : '';
  const temp = TEMPS.find((t) => t === sp.temp) ?? '';

  const db = createAdminSupabase();

  // Feature 054: counts per city. A user sees only their own city (038), so the stored total is NOT what users see.
  const [{ data: tally }, blocked] = await Promise.all([
    db.from('leads').select('city, niche').limit(10000),
    db.from('deleted_leads').select('source_url', { count: 'exact', head: true }),
  ]);
  const byCity = new Map<string, number>();
  let stored = 0;
  let homeShown = 0;
  for (const r of (tally ?? []) as { city: string | null; niche: string | null }[]) {
    const c = r.city || 'Unknown';
    stored += 1;
    byCity.set(c, (byCity.get(c) ?? 0) + 1);
    const isOther = !r.niche || r.niche === 'Other';
    if (c === HOME_CITY && !isOther) homeShown += 1;
  }
  const homeStored = byCity.get(HOME_CITY) ?? 0;
  const otherCities = stored - homeStored;
  const cities = [...byCity.entries()].sort((a, b) => (a[0] === HOME_CITY ? -1 : b[0] === HOME_CITY ? 1 : b[1] - a[1])).slice(0, MAX_CITY_CHIPS);
  const city = sp.city && byCity.has(sp.city) ? sp.city : '';

  let query = db.from('leads').select('id, source, source_url, post_text, contact, niche, area, city, score, posted_at').order('posted_at', { ascending: false }).limit(400);
  if (niche) query = query.eq('niche', niche);
  if (city) query = query.eq('city', city);
  if (q) query = query.ilike('post_text', `%${q.replace(/[%_,()]/g, ' ')}%`);
  const { data, error } = await query;

  const now = new Date();
  const rows = ((data ?? []) as Lead[])
    .map((l) => ({ ...l, age: ageInDays(l.posted_at, now) }))
    .map((l) => ({ ...l, label: labelFor(l.score, l.age) }))
    .filter((l) => !temp || l.label === temp)
    .slice(0, SHOWN);

  const link = (next: Params) => {
    const merged = { q, niche, temp, city, ...next };
    const qs = new URLSearchParams(Object.entries(merged).filter(([, v]) => v) as [string, string][]).toString();
    return qs ? `/admin/leads?${qs}` : '/admin/leads';
  };

  return (
    <main className="container adm">
      <h1>Leads</h1>
      <p className="adm-muted">
        {stored} leads stored in all cities. {homeStored} are in {HOME_CITY} and {otherCities} are in other cities: users only see their own city. Of the {HOME_CITY} leads, {homeShown} can be shown to a {HOME_CITY} user ({homeStored - homeShown} are in category Other, which no sign-up category matches), and a user sees only the categories they chose. {blocked.count ?? 0} deleted posts are blocked from coming back. Showing the newest {rows.length} that match.
      </p>
      <QualityCheck />

      <form method="get" className="adm-search">
        <input className="adm-input" name="q" defaultValue={q} placeholder="Search the post text" aria-label="Search the post text" />
        {niche && <input type="hidden" name="niche" value={niche} />}
        {temp && <input type="hidden" name="temp" value={temp} />}
        {city && <input type="hidden" name="city" value={city} />}
        <button className="adm-btn adm-primary">Search</button>
      </form>

      <div className="adm-chips" aria-label="Filter by city">
        <Link href={link({ city: '' })} aria-current={!city ? 'true' : undefined}>All cities ({stored})</Link>
        {cities.map(([c, n]) => <Link key={c} href={link({ city: c })} aria-current={city === c ? 'true' : undefined}>{c} ({n})</Link>)}
      </div>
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

      {rows.map((l) => {
        const c = l.city || 'Unknown city';
        const hiddenReason = c !== HOME_CITY ? ` / hidden from ${HOME_CITY} users (${c})` : !l.niche || l.niche === 'Other' ? ' / hidden from users (Other)' : '';
        return (
          <div className="adm-card" key={l.id}>
            <p>
              <span className={`adm-badge adm-${l.label}`}>{l.label}</span>{' '}
              <strong>{l.niche ?? 'Other'}</strong>
              <span className="adm-muted"> / {c}{l.area && l.area !== c ? `, ${l.area}` : ''} / score {l.score} / {l.age === 0 ? 'today' : `${l.age} day${l.age === 1 ? '' : 's'} old`}{hiddenReason}</span>
            </p>
            <p className="adm-clip">{l.post_text}</p>
            <p className="adm-muted">Contact: {l.contact} / {l.source}</p>
            <div className="adm-row">
              {/^https?:\/\//.test(l.source_url) && <a className="adm-btn adm-link" href={l.source_url} target="_blank" rel="noreferrer">Open post</a>}
              <DeleteLead id={l.id} />
            </div>
          </div>
        );
      })}
    </main>
  );
}
