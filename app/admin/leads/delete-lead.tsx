'use client';

import { useState, useTransition } from 'react';
import { deleteLeadAction } from '../more-actions';

export function DeleteLead({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState('');
  return (
    <>
      <button
        type="button"
        className="adm-btn adm-danger"
        disabled={pending}
        onClick={() => {
          if (!window.confirm('Delete this lead? It stays deleted, even if the engine reads the same post again.')) return;
          setMsg('');
          start(async () => {
            try {
              const r = await deleteLeadAction(id);
              if (r.error) setMsg(`Not deleted: ${r.error}`);
              else if (r.removed === 0) setMsg('Nothing was deleted. Refresh the page.');
            } catch (e) {
              console.error('delete lead failed', e);
              setMsg('Delete failed. Try again.');
            }
          });
        }}
      >
        {pending ? 'Deleting...' : 'Delete'}
      </button>
      {msg && <span className="adm-error" role="alert">{msg}</span>}
    </>
  );
}
