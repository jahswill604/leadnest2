"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";
import { NICHES } from "@/lib/site";

// Onboarding wizard. Step 1 (niche and lead type) is built. Steps 2 to 4 come in chunks 12 to 14,
// and saving to Supabase comes in chunk 15. Until then the answers live in this browser session only.
type LeadType = "looking" | "agent" | "both";

const LEAD_TYPES: { value: LeadType; title: string; text: string }[] = [
  { value: "looking", title: "People looking for something", text: "Buyers, renters and people who want to hire. Most users pick this." },
  { value: "agent", title: "Agents and sellers", text: "People who offer a product or service and may want a partner." },
  { value: "both", title: "Both", text: "Show me every kind of request." },
];

const TOTAL = 4;
const KEY = "leadnest-onboarding-draft";

export default function OnboardingWizard() {
  const [step, setStep] = useState(1);
  const [niches, setNiches] = useState<string[]>([]);
  const [leadType, setLeadType] = useState<LeadType>("looking");
  const [error, setError] = useState("");

  // Restore a draft so a refresh does not lose the answers.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.niches)) setNiches(d.niches);
        if (d.leadType) setLeadType(d.leadType);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ niches, leadType }));
    } catch {}
  }, [niches, leadType]);

  const toggle = (name: string) => {
    setError("");
    setNiches((cur) => (cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name]));
  };

  const next = () => {
    if (step === 1 && niches.length === 0) {
      setError("Pick at least one niche to continue.");
      return;
    }
    setStep((s) => Math.min(s + 1, TOTAL));
    window.scrollTo({ top: 0 });
  };
  const back = () => {
    setError("");
    setStep((s) => Math.max(s - 1, 1));
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="wizard">
      <div className="wizard-progress">
        <span className="wizard-step">Step {step} of {TOTAL}</span>
        <div
          className="track"
          role="progressbar"
          aria-label="Onboarding progress"
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={step}
        >
          <div className="fill" style={{ width: `${(step / TOTAL) * 100}%` }} />
        </div>
      </div>

      {step === 1 ? (
        <>
          <section aria-labelledby="q-niche">
            <h1 id="q-niche" className="wizard-q">What do you sell or offer?</h1>
            <p className="app-sub">Pick one or more niches. You only get leads that match.</p>
            <div className="pick-grid" role="group" aria-labelledby="q-niche">
              {NICHES.map((n) => {
                const on = niches.includes(n.name);
                return (
                  <button
                    type="button"
                    key={n.name}
                    className={`pick${on ? " pick-on" : ""}`}
                    aria-pressed={on}
                    onClick={() => toggle(n.name)}
                  >
                    <span className="pick-ico"><Icon name={on ? "check" : n.icon} size={20} /></span>
                    <span>{n.name}</span>
                  </button>
                );
              })}
            </div>
            {error ? <p className="form-error" role="alert">{error}</p> : null}
          </section>

          <section aria-labelledby="q-type" style={{ marginTop: 36 }}>
            <h2 id="q-type" className="wizard-q2">Which leads do you want?</h2>
            <div className="choice-list" role="radiogroup" aria-labelledby="q-type">
              {LEAD_TYPES.map((t) => {
                const on = leadType === t.value;
                return (
                  <button
                    type="button"
                    key={t.value}
                    role="radio"
                    aria-checked={on}
                    className={`choice${on ? " choice-on" : ""}`}
                    onClick={() => setLeadType(t.value)}
                  >
                    <span className="radio" aria-hidden="true" />
                    <span>
                      <strong>{t.title}</strong>
                      <span className="choice-text">{t.text}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <section>
          <h1 className="wizard-q">Step {step} is coming next</h1>
          <p className="app-sub">
            Your choices so far: {niches.join(", ") || "none"}. Location, budget and alerts are built in the next chunks.
          </p>
        </section>
      )}

      <div className="wizard-actions">
        {step > 1 ? (
          <button type="button" className="btn btn-outline btn-lg" onClick={back}>Back</button>
        ) : null}
        {step < TOTAL ? (
          <button type="button" className="btn btn-lg" onClick={next}>Continue</button>
        ) : null}
      </div>
    </div>
  );
}
