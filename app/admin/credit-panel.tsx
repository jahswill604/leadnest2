'use client';

import { useState, useTransition } from 'react';
import { addCreditsAction } from './credit-actions';

type Props = { base: number; bonus: number; spent: number };

// Feature 055, changed in 080: add extra credits for today. The daily cap is on, so Left is the real number of credits that may still be spent today.
export function CreditPanel({ base, bonus, spent }: Props) {
  const [amount, setAmount] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const total = base + bonus;
  const left = Math.max(0, total - spent);
  const n = Math.floor(Number(amount));
  const valid = Number.isFinite(n) && n >= 1 && !pending;

  function add() {
    start(async () => {
      try {
        const r = await addCreditsAction(n);
        setResult(r);
        if (r.ok) setAmount('');
      } catch (e) {
        console.error('add credits request failed', e);
        setResult({ ok: false, message: 'Could not reach the server. Try again.' });
      }
    });
  }

  return (
    <section className="adm-card">
      <h3>Add credits for today</h3>
      <p className="adm-muted">
        Today: own allowance {base} + extra {bonus} = {total}. Used {spent}. Left {left}.
      </p>
      {left === 0 && <p className="adm-error">No credits left today. Searches are waiting. Add credits to carry on.</p>}
      <p>
        <label htmlFor="credit-amount">How many credits to add</label>
      </p>
      <div className="adm-row">
        <input id="credit-amount" className="adm-input" inputMode="numeric" pattern="[0-9]*" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))} autoComplete="off" />
        <button type="button" className="adm-btn adm-primary" disabled={!valid} onClick={add}>Add and continue research</button>
      </div>
      <p className="adm-muted">
        Adding credits raises today’s allowance at once and carries on the research where it stopped. Pages and posts already read are never read or saved again, and searches done in the last 20 hours are skipped.
      </p>
      <p className="adm-muted">
        Extra credits are for today only. Anything left at the end of the day is gone, and tomorrow starts from its own allowance. Credits you spend are really taken from your Firecrawl keys, so tomorrow’s plan starts from what the keys still hold.
      </p>
      {result && <p className={result.ok ? 'adm-good' : 'adm-error'} role="status">{result.message}</p>}
    </section>
  );
}
