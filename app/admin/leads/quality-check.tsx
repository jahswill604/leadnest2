import { findLowIntent } from '../quality';
import { approveLeadAction, removeLowIntentAction } from '../more-actions';
import { DeleteLead } from './delete-lead';

// Feature 050: every flagged lead can be read in full here (no leaving the app), opened on X, approved or deleted.
export async function QualityCheck() {
  let bad: Awaited<ReturnType<typeof findLowIntent>> = [];
  try {
    bad = await findLowIntent();
  } catch (e) {
    console.error('quality check failed', e instanceof Error ? e.message : e);
    return <div className="adm-card"><p className="adm-error">Could not run the quality check.</p></div>;
  }
  if (bad.length === 0) return <div className="adm-card"><p className="adm-good">Quality check: every stored social lead shows a clear request, or you approved it.</p></div>;
  return (
    <div className="adm-card">
      <p><strong>Quality check: {bad.length} stored lead(s) do not show a clear request</strong></p>
      <p className="adm-muted">For each one: read the full post, open it on X, Approve to keep it as a lead, or Delete it.</p>
      {bad.map((b) => (
        <div className="adm-card" key={b.id}>
          <p><span className="adm-error">{b.reason}</span>{b.poster ? <span className="adm-muted"> / {b.poster}</span> : null}</p>
          <details>
            <summary>{b.text.slice(0, 90)}{b.text.length > 90 ? '... (tap to read the full post)' : ''}</summary>
            <p className="adm-clip" style={{ whiteSpace: 'pre-wrap' }}>{b.text}</p>
          </details>
          <div className="adm-row">
            {/^https?:\/\//.test(b.url) && <a className="adm-btn adm-link" href={b.url} target="_blank" rel="noreferrer">Open on X</a>}
            <form action={approveLeadAction.bind(null, b.id)}><button className="adm-btn adm-primary">Approve</button></form>
            <DeleteLead id={b.id} />
          </div>
        </div>
      ))}
      <form action={removeLowIntentAction}><button className="adm-btn adm-danger">Delete all {bad.length}</button></form>
      <p className="adm-muted">Market Square leads are not checked here. Deleting cannot be undone, and the post will not come back.</p>
    </div>
  );
}
