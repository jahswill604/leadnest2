"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";
import "./onboarding-fields.css";
import { NICHES, AREAS, SITE } from "@/lib/site";

// Onboarding wizard. Steps 1 (niche and lead type), 2 (location) and 3 (budget and business) are built.
// Step 4 comes in chunk 14, and saving to Supabase comes in chunk 15.
// Until then the answers live in this browser session only.
type LeadType = "looking" | "agent" | "both";

const LEAD_TYPES: { value: LeadType; title: string; text: string }[] = [
  { value: "looking", title: "People looking for something", text: "Buyers, renters and people who want to hire. Most users pick this." },
  { value: "agent", title: "Agents and sellers", text: "People who offer a product or service and may want a partner." },
  { value: "both", title: "Both", text: "Show me every kind of request." },
];

const TOTAL = 4;
const KEY = "leadnest-onboarding-draft";
const SELLS_MAX = 200;
const NAME_MAX = 80;

// Keep digits only, no leading zeros, at most 12 digits. Stored as a string, shown with commas.
const digits = (v: string) => v.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
const money = (v: string) => (v ? Number(v).toLocaleString("en-NG") : "");

export default function OnboardingWizard() {
  const [step, setStep] = useState(1);
  const [niches, setNiches] = useState<string[]>([]);
  const [leadType, setLeadType] = useState<LeadType>("looking");
  const [areas, setAreas] = useState<string[]>([]);
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [sells, setSells] = useState("");
  const [businessName, setBusinessName] = useState("");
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
        if (typeof d.budgetMin === "string") setBudgetMin(digits(d.budgetMin));
        if (typeof d.budgetMax === "string") setBudgetMax(digits(d.budgetMax));
        if (typeof d.sells === "string") setSells(d.sells.slice(0, SELLS_MAX));
        if (typeof d.businessName === "string") setBusinessName(d.businessName.slice(0, NAME_MAX));
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        KEY,
        JSON.stringify({ niches, leadType, areas, budgetMin, budgetMax, sells, businessName })
      );
    } catch {}
  }, [niches, leadType, areas, budgetMin, budgetMax, sells, businessName]);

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
    if (step === 3 && budgetMin && budgetMax && Number(budgetMin) > Number(budgetMax)) {
      setError("The lowest budget cannot be higher than the highest budget.");
      return;
    }
    setError("");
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
      ) : step === 3 ? (
        <section aria-labelledby="q-biz">
          <h1 id="q-biz" className="wizard-q">Tell us about your business</h1>
          <p className="app-sub">Everything on this step is optional. You can skip it and edit it later in settings.</p>

          <div className="field" role="group" aria-labelledby="l-budget" aria-describedby="h-budget">
            <span id="l-budget" className="field-label">Budget range of the leads you want <span className="field-opt">(optional)</span></span>
            <span id="h-budget" className="field-hint">In naira. We use it to rank leads that state a budget. Leave it empty for any budget.</span>
            <div className="range-row">
              <div>
                <label htmlFor="budget-min" className="field-hint">Lowest</label>
                <div className="money">
                  <span className="money-sign" aria-hidden="true">₦</span>
                  <input
                    id="budget-min"
                    className="input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    value={money(budgetMin)}
                    onChange={(e) => { setError(""); setBudgetMin(digits(e.target.value)); }}
                    aria-invalid={error ? true : undefined}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="budget-max" className="field-hint">Highest</label>
                <div className="money">
                  <span className="money-sign" aria-hidden="true">₦</span>
                  <input
                    id="budget-max"
                    className="input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="No limit"
                    value={money(budgetMax)}
                    onChange={(e) => { setError(""); setBudgetMax(digits(e.target.value)); }}
                    aria-invalid={error ? true : undefined}
                  />
                </div>
              </div>
            </div>
            {error ? <p className="form-error" role="alert">{error}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="sells" className="field-label">What do you sell or offer? <span className="field-opt">(optional)</span></label>
            <span id="h-sells" className="field-hint">One or two lines. For example: 2 bedroom flats in GRA, or phone screen repairs.</span>
            <textarea
              id="sells"
              className="input"
              maxLength={SELLS_MAX}
              value={sells}
              onChange={(e) => setSells(e.target.value)}
              aria-describedby="h-sells"
            />
            <span className="field-count" aria-hidden="true">{sells.length}/{SELLS_MAX}</span>
          </div>

          <div className="field">
            <label htmlFor="biz-name" className="field-label">Business name <span className="field-opt">(optional)</span></label>
            <input
              id="biz-name"
              className="input"
              type="text"
              autoComplete="organization"
              maxLength={NAME_MAX}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
            />
          </div>
        </section>
      ) : (
        <section>
          <h1 className="wizard-q">Step {step} is coming next</h1>
          <p className="app-sub">
            Your choices so far: {niches.join(", ") || "none"}; {areas.length ? areas.join(", ") : `all of ${SITE.city}`}.
            Lead temperature, freshness window and alerts are built in the next chunk.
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
