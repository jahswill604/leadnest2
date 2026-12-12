import { requireAdmin } from '@/lib/admin';

// Feature 041: how many keys the server sees and what is left on each. Key values never leave the server. The check costs no credits.
async function remaining(key: string): Promise<number | null> {
  try {
    const res = await fetch('https://api.firecrawl.dev/v2/team/credit-usage', {
      headers: { Authorization: `Bearer ${key}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error('credit check failed with status', res.status);
      return null;
    }
    const body = await res.json();
    const n = body?.data?.remainingCredits;
    return typeof n === 'number' ? n : null;
  } catch (e) {
    console.error('credit check failed', e instanceof Error ? e.message : e);
    return null;
  }
}

export async function KeyStatus() {
  await requireAdmin();
  const all = `${process.env.FIRECRAWL_API_KEYS ?? ''},${process.env.FIRECRAWL_API_KEY ?? ''}`;
  const keys = [...new Set(all.split(',').map((k) => k.trim()).filter(Boolean))];
  const left = await Promise.all(keys.map(remaining));
  const total = left.reduce<number>((n, v) => n + (v ?? 0), 0);
  return (
    <section className="container adm-keys">
      <div className="adm-card">
        <p><strong>Firecrawl keys found: {keys.length}</strong></p>
        <p>Credits left on keys that answered: {total}</p>
        {left.map((v, i) => (
          <p key={i} className={v === null ? 'adm-error' : 'adm-muted'}>Key {i + 1}: {v === null ? 'could not check' : `${v} left`}</p>
        ))}
        <p className="adm-muted">Keys from the same Firecrawl account share credits, so the total can count them twice.</p>
      </div>
    </section>
  );
}
