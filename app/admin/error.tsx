'use client';

import { useEffect } from 'react';
import './admin.css';

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('admin page error', error);
  }, [error]);
  return (
    <main className="container adm">
      <h1>Something went wrong</h1>
      <p className="adm-muted">Your saved data is safe. {error.digest ? `Error code: ${error.digest}.` : ''}</p>
      <button type="button" className="adm-btn adm-primary" onClick={reset}>Try again</button>
    </main>
  );
}
