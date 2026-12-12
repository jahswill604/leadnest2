'use client';

import { useState, useTransition } from 'react';
import { unusedBonus } from '@/lib/engine/budget-calc';
import { addCreditsAction, carryBonusAction } from './credit-actions';

type Props = { base: number; bonus: number; spent: number; carry: boolean };

// Feature 055: add extra credits for today and decide whether the unused part moves to tomorrow.
export function CreditPanel({ base, bonus, spent, carry }: Props) {
  const [amount, setAmount] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const total = base + bonus;
  const left = Math.max(0, total - spent);
  const unused = unusedBonus({ allowance: base, bonus }, spent);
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

  function switchCarry() {
    start(async () => {
      try {
        setResult(await carryBonusAction(!carry));
      } catch (e) {
        console.error('carry request failed', e);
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
      <p>
        <label htmlFor="credit-amount">How many credits to add</label>
      </p>
      <div className="adm-row">
        <input id="credit-amount" className="adm-input" inputMode="numeric" pattern="[0-9]*" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))} autoComplete="off" />
        <button type="button" className="adm-btn adm-primary" disabled={!valid} onClick={add}>Add and continue research</button>
      </div>
      <p className="adm-muted">
        Adding credits carries on the research where it stopped. Pages and posts already read are never read or saved again, and searches done in the last 20 hours are skipped.
      </p>
      {bonus > 0 && (
        <>
          <p className="adm-muted">
            Unused extra right now: {unused}. {carry ? 'If it is not used today, it is added to tomorrow’s allowance.' : 'It will NOT be added to tomorrow’s allowance.'}
          </p>
          <div className="adm-row">
            <button type="button" className="adm-btn" disabled={pending} onClick={switchCarry}>
              {carry ? 'Do not add unused extra to tomorrow' : 'Add unused extra to tomorrow'}
            </button>
          </div>
        </>
      )}
      <p className="adm-muted">Credits you spend are really taken from your Firecrawl keys, so tomorrow’s plan starts from what the keys still hold. Nothing more is taken off tomorrow.</p>
      {result && <p className={result.ok ? 'adm-good' : 'adm-error'} role="status">{result.message}</p>}
    </section>
  );
}
