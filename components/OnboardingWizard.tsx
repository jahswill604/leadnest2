"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";
import { NICHES, AREAS, SITE } from "@/lib/site";

// Onboarding wizard. Steps 1 (niche and lead type) and 2 (location) are built. Steps 3 and 4 come in
// chunks 13 and 14, and saving to Supabase comes in chunk 15. Until then the answers live in this browser session only.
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
  const [areas, setAreas] = useState<string[]>([]);
  const [error, setError] = useState("");

  // Restore a draft so a refresh does not lose the answers.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.niches)) setNiches(d.niches);
        if (d.leadType) setLeadType(d.leadType);
        if (Array.isArray(d.areas)) setAreas(d.areas.filter((a: string) => AREAS.includes(a)));
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ niches, leadType, areas }));
    } catch {}
  }, [niches, leadType, areas]);

  const toggle = (name: string) => {
    setError("");
    setNiches((cur) => (cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name]));
  };

  const toggleArea = (name: string) => {
    setAreas((cur) => (cur.includes(name) ? cur.filter((a) => a !== name) : [...cur, name]));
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
      ) : step === 2 ? (
        <>
          <section aria-labelledby="q-city">
            <h1 id="q-city" className="wizard-q">Where do you want leads from?</h1>
            <p className="app-sub">LeadNest covers one city for now. More cities will follow.</p>
            <div className="choice-list">
              <div className="choice choice-on">
                <span className="radio" aria-hidden="true" />
                <span>
                  <strong>{SITE.city}, Nigeria</strong>
                  <span className="choice-text">Every lead is checked to be in this city.</span>
                </span>
              </div>
            </div>
          </section>

          <section aria-labelledby="q-area" style={{ marginTop: 36 }}>
            <h2 id="q-area" className="wizard-q2">Pick neighborhoods (optional)</h2>
            <p className="app-sub">Skip this to see leads from all of {SITE.city}.</p>
            <div className="pick-grid" role="group" aria-labelledby="q-area">
              {AREAS.map((a) => {
                const on = areas.includes(a);
                return (
                  <button
                    type="button"
                    key={a}
                    className={`pick${on ? " pick-on" : ""}`}
                    aria-pressed={on}
                    onClick={() => toggleArea(a)}
                  >
                    <span className="pick-ico">{on ? <Icon name="check" size={20} /> : null}</span>
                    <span>{a}</span>
                  </button>
                );
              })}
            </div>
            <p className="app-sub" style={{ marginTop: 16 }} aria-live="polite">
              {areas.length === 0
                ? `All of ${SITE.city}`
                : `${areas.length} ${areas.length === 1 ? "neighborhood" : "neighborhoods"} selected`}
            </p>
          </section>
        </>
      ) : (
        <section>
          <h1 className="wizard-q">Step {step} is coming next</h1>
          <p className="app-sub">
            Your choices so far: {niches.join(", ") || "none"}; {areas.length ? areas.join(", ") : `all of ${SITE.city}`}.
            Budget and alerts are built in the next chunks.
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
