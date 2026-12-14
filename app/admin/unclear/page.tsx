import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { countUnscanned } from '@/lib/engine/rescan';
import { arrange, facets, topKeys, sourceOf, whysOf, hasContact, AGES, AGE_LABEL, PAGE_SIZE, SOURCES, WHY_LIST, type UnclearRow, type Filters } from '@/lib/engine/unclear-calc';
import { DeleteLead } from '../leads/delete-lead';
import { approveUnclearAction } from './actions';
import { undoCountAction } from './bulk-actions';
import { isJunkAddress } from '@/lib/engine/catchall-calc';
import { BulkTools } from './bulk-bar';
import { ScanButton } from './scan-button';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // the scan runs as a server action of this page
export const metadata = { title: 'Unclear intent', robots: { index: false, follow: false } };

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const COLUMNS = 'id, source, source_url, post_text, city, niche, intent_reason, posted_at, contact';
const BULK = 'bulk';

/** Feature 073a: every waiting post is loaded (the list is small), then filtered, ranked and paged in code. */
async function loadAll() {
  const db = createAdminSupabase();
  const rows: UnclearRow[] = [];
  let error: string | null = null;
  for (let from = 0; from < 10_000; from += 1000) {
    const { data, error: e } = await db.from('leads').select(COLUMNS).eq('intent_status', 'unclear').order('posted_at', { ascending: false }).range(from, from + 999);
    if (e) { error = e.message; break; }
    rows.push(...((data ?? []) as UnclearRow[]));
    if (!data || data.length < 1000) break;
  }
  return { rows, error };
}

export default async function UnclearPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const sp = await searchParams;
  const f: Filters = { source: one(sp.source), why: one(sp.why), city: one(sp.city), cat: one(sp.cat), age: one(sp.age), contact: one(sp.contact), q: one(sp.q)?.trim(), sort: one(sp.sort) };
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const now = new Date();
  const [{ rows, error }, left, undoCount] = await Promise.all([loadAll(), countUnscanned(), undoCountAction().catch(() => 0)]);
  const junk = rows.filter((r) => isJunkAddress(r.source_url));
  const fc = facets(rows, now);
  const list = arrange(rows, f, now);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const shown = list.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const active = Object.entries(f).some(([k, v]) => v && k !== 'sort');

  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v) q.set(k, v);
    if (p > 1) q.set('page', String(p));
    const s = q.toString();
    return s ? `/admin/unclear?${s}` : '/admin/unclear';
  };
  const sel = { padding: '8px', borderRadius: 8, maxWidth: '100%' } as const;
  const opt = (c: Record<string, number>, keys: string[]) => keys.map((k) => <option key={k} value={k}>{`${k} (${c[k] ?? 0})`}</option>);

  return (
    <main className="container adm">
      <h1>Unclear intent</h1>
      <p className="adm-muted">{rows.length} posts waiting for you. Users cannot see them. Tap List it to show one, or Delete to block it for good.</p>
      <ScanButton left={left} />
      {error && <div className="adm-card"><p className="adm-error">Could not load the list.</p><p className="adm-muted">{error}</p></div>}

      <form method="get" className="adm-card">
        <p><strong>Filter</strong><span className="adm-muted"> / {list.length} of {rows.length} shown{active ? '' : ', best first'}</span></p>
        <div className="adm-row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <select name="source" defaultValue={f.source ?? ''} style={sel} aria-label="Source"><option value="">All sources</option>{opt(fc.source, SOURCES.filter((s) => fc.source[s]))}</select>
          <select name="why" defaultValue={f.why ?? ''} style={sel} aria-label="Reason"><option value="">All reasons</option>{opt(fc.why, WHY_LIST.filter((w) => fc.why[w]))}</select>
          <select name="city" defaultValue={f.city ?? ''} style={sel} aria-label="City"><option value="">All cities</option>{opt(fc.city, topKeys(fc.city, 'Port Harcourt'))}</select>
          <select name="cat" defaultValue={f.cat ?? ''} style={sel} aria-label="Category"><option value="">All categories</option>{opt(fc.cat, topKeys(fc.cat))}</select>
          <select name="age" defaultValue={f.age ?? ''} style={sel} aria-label="Age"><option value="">Any age</option>{AGES.map((d) => <option key={d} value={d}>{`${AGE_LABEL[d]} (${fc.age[d] ?? 0})`}</option>)}</select>
          <select name="sort" defaultValue={f.sort ?? 'best'} style={sel} aria-label="Order"><option value="best">Best first</option><option value="new">Newest first</option></select>
        </div>
        <div className="adm-row" style={{ flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          <label><input type="checkbox" name="contact" value="1" defaultChecked={f.contact === '1'} /> Has a way to contact ({fc.contact})</label>
          <input type="search" name="q" defaultValue={f.q ?? ''} placeholder="Search the text" style={{ ...sel, flex: 1, minWidth: 140 }} />
          <button className="adm-btn adm-primary">Apply</button>
          {active && <Link className="adm-btn adm-link" href="/admin/unclear">Clear</Link>}
        </div>
      </form>

      <form id={BULK} />
      <BulkTools formId={BULK} hasPosts={shown.length > 0} jobCount={fc.why['Job post'] ?? 0} junkCount={junk.length} junkSample={junk.slice(0, 4).map((r) => r.source_url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60))} undoCount={undoCount} />

      {!error && shown.length === 0 && <div className="adm-card"><p>{rows.length === 0 ? 'Nothing to review.' : 'No post matches these filters.'}</p></div>}
      {shown.map((l) => (
        <div className="adm-card" key={l.id}>
          <p>
            <input type="checkbox" className="bulk-tick" name="ids" value={l.id} form={BULK} aria-label="Tick this post" style={{ marginRight: 8 }} />
            <strong>{l.intent_reason ?? 'Not sure'}</strong>
            <span className="adm-muted"> / {sourceOf(l.source)} / {l.city ?? 'Unknown city'} / {l.niche ?? 'No category'} / {new Date(l.posted_at).toISOString().slice(0, 10)}{hasContact(l) ? ' / has contact' : ''}{whysOf(l.intent_reason).includes('AI unsure') ? ' / checked by AI' : ''}</span>
          </p>
          <p>{l.post_text}</p>
          <div className="adm-row">
            <form action={approveUnclearAction.bind(null, l.id)}><button className="adm-btn adm-primary">List it</button></form>
            {/^https?:\/\//.test(l.source_url) && <a className="adm-btn adm-link" href={l.source_url} target="_blank" rel="noreferrer">Open post</a>}
            <DeleteLead id={l.id} />
          </div>
        </div>
      ))}

      {pages > 1 && (
        <div className="adm-row" style={{ justifyContent: 'space-between' }}>
          {cur > 1 ? <Link className="adm-btn adm-link" href={href(cur - 1)}>Previous</Link> : <span />}
          <span className="adm-muted">Page {cur} of {pages}</span>
          {cur < pages ? <Link className="adm-btn adm-link" href={href(cur + 1)}>Next</Link> : <span />}
        </div>
      )}
    </main>
  );
}
