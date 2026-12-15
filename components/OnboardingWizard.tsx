"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "./Icon";
import "./onboarding-fields.css";
import "./settings-101.css";
import { NICHES, AREAS, SITE } from "@/lib/site";
import { nicheLimit, type Plan } from "@/lib/plans";
import { saveOnboarding } from "@/app/onboarding/actions";

// Onboarding wizard: THREE steps. 1 niches, 2 location, 3 lead strength (plus the fixed freshness window and a note
// about notifications). There is no business, budget or "what you sell" step: the owner removed it on purpose. Do not add it back.
// Handoff 94: the "Which leads do you want?" question was removed because nothing in the app used the answer, and the email
// alert choice was removed because no email is sent yet (WhatsApp, Telegram and email alerts are shown as coming soon).
// The same wizard is used to EDIT answers from Settings: `initial` pre-fills it and `editing` changes the buttons.
// Owner rules: users choose only hot, or hot and warm; the freshness window is fixed at 28 days (do not add the 14 and 7 day options back).
// The city is fixed to Port Harcourt; neighborhoods sit in a collapsible dropdown (closed by default).
// Finish saves through the server action in app/onboarding/actions.ts and opens the dashboard.
// Feature 085a: free accounts pick 1 niche.
// The real limit is enforced on the server and in the database; this screen only mirrors it.
// Feature 101: on the free plan, tapping a second niche no longer swaps silently. A panel opens: "Free includes 1 niche" with
// "Switch to <niche>" (replaces the current one) and "See Pro". The last niche cannot be removed (at least 1 is always kept).
// Feature 108: `maxNiches` comes from the server (trial and paid Pro = 3, the owner = any number). Without it the plan decides.
type Temperature = "hot" | "hot_warm";

// Fixed freshness window. Saved as profiles.window_days = 28 (by the server action).
const WINDOW_DAYS = 28;

const TEMPERATURES: { value: Temperature; title: string; text: string }[] = [
  { value: "hot_warm", title: "Hot and warm", text: "Strong and promising requests. Recommended." },
  { value: "hot", title: "Hot only", text: "Only the strongest and freshest requests, so you see fewer leads." },
];

const TOTAL = 3;
const KEY = "leadnest-onboarding-draft";

export type OnboardingInitial = { niches: string[]; areas: string[]; temperature: Temperature };

export default function OnboardingWizard({
  initial,
  editing = false,
  plan = "free",
  maxNiches,
}: {
  initial?: OnboardingInitial | null;
  editing?: boolean;
  plan?: Plan;
  maxNiches?: number;
}) {
  const router = useRouter();
  const limit = maxNiches ?? nicheLimit(plan);
  const single = limit === 1;

  const [step, setStep] = useState(1);
  const [niches, setNiches] = useState<string[]>((initial?.niches ?? []).slice(0, limit));
  // The niche a free person tapped while already following one. Null = no panel.
  const [locked, setLocked] = useState<string | null>(null);
  const [areas, setAreas] = useState<string[]>(initial?.areas ?? []);
  const [areasOpen, setAreasOpen] = useState((initial?.areas ?? []).length > 0);
  const [temperature, setTemperature] = useState<Temperature>(initial?.temperature ?? "hot_warm");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Restore a draft so a refresh does not lose the answers. Anything unknown or old is ignored.
  // When editing, the saved answers are the starting point and no draft is used.
  const [restored, setRestored] = useState(editing);
  useEffect(() => {
    if (editing) return;
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const known = NICHES.map((n) => n.name);
        if (Array.isArray(d.niches)) setNiches(d.niches.filter((n: string) => known.includes(n)).slice(0, limit));
        if (Array.isArray(d.areas)) {
          const kept = d.areas.filter((a: string) => AREAS.includes(a));
          setAreas(kept);
          if (kept.length > 0) setAreasOpen(true);
        }
        if (TEMPERATURES.some((t) => t.value === d.temperature)) setTemperature(d.temperature);
      }
    } catch {}
    setRestored(true);
  }, [editing, limit]);

  useEffect(() => {
    if (editing || !restored) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ niches, areas, temperature }));
    } catch {}
  }, [editing, restored, niches, areas, temperature]);

  const toggle = (name: string) => {
    setError("");
    // Tapping the chosen niche again: remove it, but never the last one.
    if (niches.includes(name)) {
      if (niches.length > 1) setNiches(niches.filter((n) => n !== name));
      setLocked(null);
      return;
    }
    // Free plan, already following one: open the panel instead of changing anything.
    if (single && niches.length === 1) {
      setLocked(name);
      return;
    }
    // Pro (trial or paid) has a top number of niches.
    if (!single && niches.length >= limit) {
      setLocked(null);
      setError(`Pro includes up to ${limit} niches. Tap one you picked to remove it first.`);
      return;
    }
    setLocked(null);
    setNiches(single ? [name] : [...niches, name]);
  };

  const switchTo = () => {
    if (!locked) return;
    setNiches([locked]);
    setLocked(null);
  };

  const toggleArea = (name: string) => {
    setAreas((cur) => (cur.includes(name) ? cur.filter((a) => a !== name) : [...cur, name]));
  };

  const next = () => {
    if (step === 1 && niches.length === 0) {
      setError(single ? "Pick a niche to continue." : "Pick at least one niche to continue.");
      return;
    }
    setError("");
    setLocked(null);
    setStep((s) => Math.min(s + 1, TOTAL));
    window.scrollTo({ top: 0 });
  };
  const back = () => {
    setError("");
    setStep((s) => Math.max(s - 1, 1));
    window.scrollTo({ top: 0 });
  };

  const finish = async () => {
    if (saving) return;
    if (niches.length === 0) {
      setStep(1);
      setError(single ? "Pick a niche to continue." : "Pick at least one niche to continue.");
      window.scrollTo({ top: 0 });
      return;
    }

    setSaving(true);
    setError("");

    try {
      const result = await saveOnboarding({ niches, areas, temperature });
      if (!result.ok) {
        setError(result.error);
        setSaving(false);
        return;
      }
      try {
        sessionStorage.removeItem(KEY);
      } catch {}
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("We could not save your answers. Check your connection and tap Finish again.");
      setSaving(false);
    }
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
            <p className="app-sub">
              {single
                ? "Pick the one niche you want leads for. More niches come with Pro."
                : limit < 99
                  ? `Pick up to ${limit}. You will only see leads that match.`
                  : "Pick one or more. You will only see leads that match."}
            </p>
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

            {locked ? (
              <div className="niche-lock" role="status">
                <strong>Free includes 1 niche</strong>
                <p>You follow {niches[0]}. Switch to {locked}, or see Pro to follow more than one.</p>
                <div className="niche-lock-actions">
                  <button type="button" className="btn btn-lg" onClick={switchTo}>Switch to {locked}</button>
                  <Link className="btn btn-outline btn-lg" href={editing ? "/dashboard/settings#plan" : "/pricing"}>See Pro</Link>
                  <button type="button" className="niche-lock-keep" onClick={() => setLocked(null)}>Keep {niches[0]}</button>
                </div>
              </div>
            ) : null}

            {error ? <p className="form-error" role="alert">{error}</p> : null}
          </section>

        </>
      ) : step === 2 ? (
        <>
          <section aria-labelledby="q-city">
            <h1 id="q-city" className="wizard-q">Where do you want leads from?</h1>
            <p className="app-sub">LeadNest covers one city for now. More cities will follow.</p>
            <div className="choice-list">
              <div className="choice choice-on choice-fixed">
                <span className="radio" aria-hidden="true" />
                <span>
                  <strong>{SITE.city}, Nigeria</strong>
                  <span className="choice-text">Every lead is checked to be in this city.</span>
                </span>
              </div>
            </div>
          </section>

          <details
            className="fold"
            open={areasOpen}
            onToggle={(e) => setAreasOpen(e.currentTarget.open)}
          >
            <summary>
              <span>
                <span className="fold-title">Narrow it to neighborhoods (optional)</span>
                <span className="fold-sub" aria-live="polite">
                  {areas.length === 0
                    ? `Showing all of ${SITE.city}. Tap to add neighborhoods.`
                    : `${areas.length} ${areas.length === 1 ? "neighborhood" : "neighborhoods"} selected`}
                </span>
              </span>
            </summary>
            <div className="fold-body">
              <div className="pick-grid" role="group" aria-label="Neighborhoods">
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
            </div>
          </details>
        </>
      ) : (
        <>
          <section aria-labelledby="q-temp">
            <h1 id="q-temp" className="wizard-q">How strong should your leads be?</h1>
            <p className="app-sub">Every lead is scored from 0 to 100. Weak leads (below 50) are never shown.</p>
            <div className="choice-list" role="radiogroup" aria-labelledby="q-temp">
              {TEMPERATURES.map((t) => {
                const on = temperature === t.value;
                return (
                  <button
                    type="button"
                    key={t.value}
                    role="radio"
                    aria-checked={on}
                    className={`choice${on ? " choice-on" : ""}`}
                    onClick={() => setTemperature(t.value)}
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

          <section aria-labelledby="q-window" style={{ marginTop: 36 }}>
            <h2 id="q-window" className="wizard-q2">How fresh are the leads?</h2>
            <div className="choice-list">
              <div className="choice choice-on choice-fixed">
                <span className="radio" aria-hidden="true" />
                <span>
                  <strong>Last {WINDOW_DAYS} days</strong>
                  <span className="choice-text">Every lead we keep is from the last {WINDOW_DAYS} days. Older ones are removed.</span>
                </span>
              </div>
            </div>
          </section>

          <p className="wizard-note">
            <strong>Notifications:</strong> your leads appear in your dashboard. Email, WhatsApp and Telegram alerts are coming soon.
          </p>

          {error ? <p className="form-error" role="alert">{error}</p> : null}
        </>
      )}

      <div className="wizard-actions">
        {step > 1 ? (
          <button type="button" className="btn btn-outline btn-lg" onClick={back} disabled={saving}>Back</button>
        ) : editing ? (
          <Link className="btn btn-outline btn-lg" href="/dashboard/settings">Cancel</Link>
        ) : null}
        {step < TOTAL ? (
          <button type="button" className="btn btn-lg" onClick={next}>Continue</button>
        ) : (
          <button type="button" className="btn btn-lg" onClick={finish} disabled={saving}>
            {saving ? "Saving..." : editing ? "Save changes" : "Finish"}
          </button>
        )}
      </div>
    </div>
  );
}
