'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { setAutoAction, startResearchAction, stepResearchAction, stopResearchAction } from './actions';

type Props = {
  auto: boolean;
  active: boolean;
  finishedAt: string | null;
  steps: number;
  credits: number;
  note: string | null;
};

function firstLine(p: Props): string {
  if (p.active) return `A research is open: ${p.steps} steps, ${p.credits} credits so far.`;
  if (p.finishedAt) return `Last research finished ${new Date(p.finishedAt).toUTCString()}: ${p.steps} steps, ${p.credits} credits. ${p.note ?? ''}`;
  return 'No research has run yet.';
}

export function ResearchPanel(p: Props) {
  const router = useRouter();
  const [auto, setAuto] = useState(p.auto);
  const [active, setActive] = useState(p.active);
  const [running, setRunning] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [line, setLine] = useState(firstLine(p));
  const stop = useRef(false);

  // Drives the research from this screen: one step after another until it finishes. Closing the page only pauses the watching.
  async function loop() {
    stop.current = false;
    setRunning(true);
    try {
      for (;;) {
        if (stop.current) {
          setLine('Stopped watching. The research is still open; press Continue research to carry on.');
          break;
        }
        const r = await stepResearchAction();
        if (r.state === 'running') {
          setLine(`Step ${r.steps} done: ${r.credits} credits used in this research.`);
          continue;
        }
        setActive(false);
        setLine(`Finished after ${r.steps} steps, ${r.credits} credits. ${r.note ?? ''}`);
        break;
      }
    } catch (e) {
      setLine(`A step failed: ${e instanceof Error ? e.message : 'unknown error'}. Press Continue research to try again.`);
    }
    setRunning(false);
    router.refresh();
  }

  async function runNow() {
    try {
      await startResearchAction();
      setActive(true);
    } catch (e) {
      setLine(`Could not start: ${e instanceof Error ? e.message : 'unknown error'}`);
      return;
    }
    await loop();
  }

  async function endNow() {
    stop.current = true;
    await stopResearchAction();
    setActive(false);
    setLine('Research ended by you.');
    router.refresh();
  }

  async function toggleMode() {
    setSwitching(true);
    try {
      const next = !auto;
      await setAutoAction(next);
      setAuto(next);
    } catch (e) {
      setLine(`Could not switch mode: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    setSwitching(false);
  }

  return (
    <>
      <div className="adm-card">
        <p><strong>Mode: {auto ? 'Automatic' : 'Manual'}</strong></p>
        <p className="adm-muted">
          {auto
            ? 'One research starts by itself every 24 hours, and you can still press the button.'
            : 'Nothing runs by itself. Research starts only when you press the button.'}
        </p>
        <button className="adm-btn" onClick={toggleMode} disabled={switching || running}>
          {auto ? 'Switch to Manual' : 'Switch to Automatic'}
        </button>
      </div>

      <div className="adm-card">
        <p>{line}</p>
        {!running && (
          <button className="adm-btn adm-primary" onClick={active ? loop : runNow}>
            {active ? 'Continue research' : 'Run research now'}
          </button>
        )}
        {running && (
          <div className="adm-row">
            <button className="adm-btn" onClick={() => { stop.current = true; }}>Stop watching</button>
            <button className="adm-btn adm-danger" onClick={endNow}>End this research</button>
          </div>
        )}
        <p className="adm-muted">
          A research works through Market Square and X searches until today's credits are used up or there is nothing new, then stops.
          Keep this page open while it runs.
        </p>
      </div>
    </>
  );
}
