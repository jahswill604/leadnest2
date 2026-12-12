import { findLowIntent } from '../quality';
import { removeLowIntentAction } from '../more-actions';

export async function QualityCheck() {
  let bad: Awaited<ReturnType<typeof findLowIntent>> = [];
  try {
    bad = await findLowIntent();
  } catch (e) {
    console.error('quality check failed', e instanceof Error ? e.message : e);
    return <div className="adm-card"><p className="adm-error">Could not run the quality check.</p></div>;
  }
  if (bad.length === 0) return <div className="adm-card"><p className="adm-good">Quality check: every stored social lead shows a clear request.</p></div>;
  return (
    <div className="adm-card">
      <p><strong>Quality check: {bad.length} stored lead(s) do not show a clear request</strong></p>
      <ul className="adm-steps">
        {bad.slice(0, 12).map((b) => (
          <li key={b.id}><span className="adm-error">{b.reason}</span>: {b.text.slice(0, 90)}{b.text.length > 90 ? '...' : ''}</li>
        ))}
      </ul>
      {bad.length > 12 && <p className="adm-muted">and {bad.length - 12} more.</p>}
      <form action={removeLowIntentAction}><button className="adm-btn adm-danger">Remove these {bad.length} leads</button></form>
      <p className="adm-muted">Market Square leads are not touched. This cannot be undone.</p>
    </div>
  );
}
