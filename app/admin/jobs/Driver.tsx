'use client';

import { useEffect } from 'react';
import { jobStepAction } from './step-action';

/** While this page is open it runs the waiting job search, one niche at a time. */
export function Driver() {
  useEffect(() => {
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    async function tick() {
      let pause = 10_000;
      try {
        const r = await jobStepAction();
        pause = r === 'more' ? 5_000 : r === 'wait' ? 30_000 : 10_000;
      } catch (e) {
        console.error('job step failed', e);
        pause = 30_000;
      }
      if (!stop) t = setTimeout(tick, pause);
    }
    tick();
    return () => { stop = true; clearTimeout(t); };
  }, []);
  return <p className="adm-muted">Keep this page open while it searches. Jobs are saved, but users cannot see them yet.</p>;
}
