'use client';

import { useTransition } from 'react';
import { deleteLeadAction } from '../more-actions';

export function DeleteLead({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="adm-btn adm-danger"
      disabled={pending}
      onClick={() => {
        if (!window.confirm('Delete this lead? This cannot be undone.')) return;
        start(async () => {
          try {
            await deleteLeadAction(id);
          } catch (e) {
            console.error('delete lead failed', e);
          }
        });
      }}
    >
      {pending ? 'Deleting...' : 'Delete'}
    </button>
  );
}
