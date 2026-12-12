'use client';

import { useState, useTransition } from 'react';
import { resetReadingAction } from './reset-actions';

export function ResetPanel() {
  const [word, setWord] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const ready = word === 'RESET' && !pending;

  function run(scope: 'skipped' | 'all') {
    start(async () => {
      try {
        setResult(await resetReadingAction(scope, word));
      } catch (e) {
        console.error('reset request failed', e);
        setResult({ ok: false, message: 'Could not reach the server. Try again.' });
      }
      setWord('');
    });
  }

  return (
    <section className="container">
      <details className="adm-card">
        <summary>Advanced</summary>
        <p className="adm-muted">Use this only after a bug. Your leads are never deleted. End any open research first.</p>
        <p><label htmlFor="reset-word">Type RESET to unlock</label></p>
        <input id="reset-word" className="adm-btn" value={word} onChange={(e) => setWord(e.target.value.toUpperCase())} autoComplete="off" />
        <div className="adm-row">
          <button type="button" className="adm-btn" disabled={!ready} onClick={() => run('skipped')}>Retry skipped pages</button>
          <button type="button" className="adm-btn adm-danger" disabled={!ready} onClick={() => run('all')}>Read everything again (uses about 1 credit per listing)</button>
        </div>
        {result && <p className={result.ok ? 'adm-good' : 'adm-error'} role="status">{result.message}</p>}
      </details>
    </section>
  );
}
