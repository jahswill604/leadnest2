'use client';

import { useState, useTransition } from 'react';
import { bulkListAction, bulkDeleteAction, deleteAllJobPostsAction } from './bulk-actions';

/** Feature 073b: select posts with the tick boxes (they belong to the form with this id), then list or delete them together. */
export function BulkBar({ formId }: { formId: string }) {
  const toggle = (on: boolean) =>
    document.querySelectorAll<HTMLInputElement>(`input[name="ids"][form="${formId}"]`).forEach((c) => { c.checked = on; });
  return (
    <div className="adm-card">
      <p><strong>Several at once</strong><span className="adm-muted"> / tick the boxes below, then tap a button</span></p>
      <div className="adm-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="adm-btn adm-link" onClick={() => toggle(true)}>Tick all on this page</button>
        <button type="button" className="adm-btn adm-link" onClick={() => toggle(false)}>Untick all</button>
        <button type="submit" form={formId} formAction={bulkListAction} className="adm-btn adm-primary">List ticked</button>
        <button
          type="submit" form={formId} formAction={bulkDeleteAction} className="adm-btn adm-danger"
          onClick={(e) => { if (!window.confirm('Delete the ticked posts? They stay deleted, even if the engine reads them again.')) e.preventDefault(); }}
        >Delete ticked</button>
      </div>
    </div>
  );
}

/** One tap to clear every job post in the list. Asks first, and shows how many. */
export function DeleteJobPosts({ count }: { count: number }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState('');
  if (count === 0) return null;
  return (
    <div className="adm-row" style={{ flexWrap: 'wrap', gap: 8 }}>
      <button
        type="button" className="adm-btn adm-danger" disabled={pending}
        onClick={() => {
          if (!window.confirm(`Delete all ${count} job posts waiting here? They stay deleted, even if the engine reads them again.`)) return;
          setMsg('');
          start(async () => {
            try {
              const r = await deleteAllJobPostsAction();
              setMsg(r.error ? `Not deleted: ${r.error}` : `Deleted ${r.removed} job posts.`);
            } catch (e) {
              console.error('delete job posts failed', e);
              setMsg('Delete failed. Try again.');
            }
          });
        }}
      >{pending ? 'Deleting...' : `Delete all ${count} job posts`}</button>
      {msg && <span className="adm-muted" role="status">{msg}</span>}
    </div>
  );
}
