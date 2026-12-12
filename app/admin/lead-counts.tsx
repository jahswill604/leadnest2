import { createAdminSupabase } from '@/lib/supabase/admin';

type Row = { category: string; city_name: string | null; hot: number; warm: number; cold: number; total: number };

// Feature 045: how many leads are stored in each category. Age decides hot, warm and cold, the same as the feed.
export async function LeadCounts() {
  const { data, error } = await createAdminSupabase().rpc('lead_counts_by_niche');
  if (error) {
    return <div className="adm-card"><p>Could not load the category counts.</p><p className="adm-muted">{error.message}</p></div>;
  }

  const byCategory = new Map<string, { name: string; hot: number; warm: number; cold: number; total: number }>();
  for (const r of (data ?? []) as Row[]) {
    const row = byCategory.get(r.category) ?? { name: r.category, hot: 0, warm: 0, cold: 0, total: 0 };
    row.hot += Number(r.hot);
    row.warm += Number(r.warm);
    row.cold += Number(r.cold);
    row.total += Number(r.total);
    byCategory.set(r.category, row);
  }
  const rows = [...byCategory.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const sum = rows.reduce((s, r) => ({ hot: s.hot + r.hot, warm: s.warm + r.warm, cold: s.cold + r.cold, total: s.total + r.total }), { hot: 0, warm: 0, cold: 0, total: 0 });
  const max = Math.max(1, ...rows.map((r) => r.total));

  if (rows.length === 0) {
    return <div className="adm-card"><p>No leads are stored yet.</p><p className="adm-muted">Counts appear here after the first research saves a match.</p></div>;
  }

  return (
    <div className="adm-card adm-cats">
      <p className="adm-cats-sum"><b>{sum.total}</b> leads stored: {sum.hot} hot, {sum.warm} warm, {sum.cold} cold.</p>
      <div className="adm-cat-head" aria-hidden="true">
        <span>Category</span><span>Share</span><span>Hot</span><span>Warm</span><span>Cold</span><span>Total</span>
      </div>
      <ul className="adm-cat-list">
        {rows.map((r) => (
          <li className="adm-cat-row" key={r.name}>
            <span className="adm-cat-name">{r.name}</span>
            <span className="adm-bar" role="img" aria-label={`${r.hot} hot, ${r.warm} warm, ${r.cold} cold`}>
              <i className="hot" style={{ width: `${(r.hot / max) * 100}%` }} />
              <i className="warm" style={{ width: `${(r.warm / max) * 100}%` }} />
              <i className="cold" style={{ width: `${(r.cold / max) * 100}%` }} />
            </span>
            <span className="adm-num" data-label="Hot">{r.hot}</span>
            <span className="adm-num" data-label="Warm">{r.warm}</span>
            <span className="adm-num" data-label="Cold">{r.cold}</span>
            <b className="adm-num adm-total" data-label="Total">{r.total}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
