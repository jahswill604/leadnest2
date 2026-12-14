'use client';

import { useState, useTransition } from 'react';
import { bulkListAction, bulkDeleteAction, deleteAllJobPostsAction, moveJunkAction, undoJunkAction } from './bulk-actions';

/** Feature 073e: every bulk control (tick boxes and bulk buttons) stays hidden until the owner taps Show bulk actions. */
export function BulkTools({ formId, hasPosts, jobCount, junkCount, junkSample, undoCount }: { formId: string; hasPosts: boolean; jobCount: number; junkCount: number; junkSample: string[]; undoCount: number }) {
  const [open, setOpen] = useState(false);
  const hide = () => {
    document.querySelectorAll<HTMLInputElement>(`input[name="ids"][form="${formId}"]`).forEach((c) => { c.checked = false; });
    setOpen(false);
  };
  return (
    <>
      {!open && <style>{'.bulk-tick{display:none}'}</style>}
      <div className="adm-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="adm-btn adm-link" onClick={() => (open ? hide() : setOpen(true))}>
          {open ? 'Hide bulk actions' : 'Show bulk actions'}
        </button>
      </div>
      {open && (
        <>
          {hasPosts && <BulkBar formId={formId} />}
          <DeleteJobPosts count={jobCount} />
          <MoveJunk count={junkCount} sample={junkSample} undoCount={undoCount} />
        </>
      )}
    </>
  );
}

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

/** Feature 085c. Moves posts whose ADDRESS is a topic page or a hidden Google redirect to the rejected list. Shows the count and examples first; Undo puts them back. */
export function MoveJunk({ count, sample, undoCount }: { count: number; sample: string[]; undoCount: number }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState('');
  const [undo, setUndo] = useState(undoCount);
  if (count === 0 && undo === 0 && !msg) return null;
  return (
    <div className="adm-card">
      <p><strong>Junk by address</strong><span className="adm-muted"> / hashtag pages and hidden Google links. Nothing is deleted for good. Undo brings them back.</span></p>
      <div className="adm-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        {count > 0 && (
          <button
            type="button" className="adm-btn adm-danger" disabled={pending}
            onClick={() => {
              if (!window.confirm(`Move ${count} posts to rejected?\n\nExamples:\n${sample.join('\n')}\n\nYou can undo this right after.`)) return;
              setMsg('');
              start(async () => {
                try {
                  const r = await moveJunkAction();
                  if (r.error) setMsg(r.error);
                  else { setMsg(`Moved ${r.moved} posts to rejected.`); setUndo(r.moved); }
                } catch (e) { console.error('move junk failed', e); setMsg('Move failed. Nothing was lost. Try again.'); }
              });
            }}
          >{pending ? 'Moving...' : `Move ${count} junk posts to rejected`}</button>
        )}
        {undo > 0 && (
          <button
            type="button" className="adm-btn adm-link" disabled={pending}
            onClick={() => start(async () => {
              try {
                const r = await undoJunkAction();
                if (r.error) setMsg(r.error);
                else { setMsg(`Put back ${r.restored} posts.`); setUndo(0); }
              } catch (e) { console.error('undo failed', e); setMsg('Undo failed. Try again.'); }
            })}
          >{`Undo (${undo} posts)`}</button>
        )}
      </div>
      {msg && <p className="adm-muted" role="status">{msg}</p>}
    </div>
  );
}
