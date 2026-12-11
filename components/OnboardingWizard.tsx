"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import Icon from "./Icon";
import "./onboarding-fields.css";
import { NICHES, AREAS, SITE } from "@/lib/site";
import { useSupabase } from "@/lib/supabase/client";

// Onboarding wizard: THREE steps. 1 niche and lead type, 2 location, 3 lead strength, freshness window
// and where alerts go. There is no business, budget or "what you sell" step: the owner removed it on purpose.
// Do not add it back. Owner rules for step 3 (2026-12-11): cold leads are never shown (only hot, or hot and warm),
// the freshness window is fixed at 28 days (the owner removed the 14 and 7 day options; do not add them back),
// and every alert also appears inside the app (always on).
// Step 2: the city is fixed to Port Harcourt; neighborhoods sit in a collapsible dropdown (closed by default).
// Chunk 15: the Finish button saves to Supabase (profiles, then the email row in alert_preferences, then
// onboarding_completed = true) and opens the dashboard. The unused columns budget_min, budget_max, sells and
// business_name are never written.
type LeadType = "looking" | "agent" | "both";
type Temperature = "hot" | "hot_warm";

// Fixed freshness window. Saved as profiles.window_days = 28.
const WINDOW_DAYS = 28;

const LEAD_TYPES: { value: LeadType; title: string; text: string }[] = [
  { value: "looking", title: "People looking for something", text: "Buyers, renters and people who want to hire. Most users pick this." },
  { value: "agent", title: "Agents and sellers", text: "People who offer a product or service and may want a partner." },
  { value: "both", title: "Both", text: "Show me every kind of request." },
];

const TEMPERATURES: { value: Temperature; title: string; text: string }[] = [
  { value: "hot_warm", title: "Hot and warm", text: "Score 50 to 100. Strong and promising requests. Recommended." },
  { value: "hot", title: "Hot only", text: "Score 80 to 100. The strongest and freshest requests, so the fewest leads." },
];

const TOTAL = 3;
const KEY = "leadnest-onboarding-draft";

export default function OnboardingWizard() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const supabase = useSupabase();

  const [step, setStep] = useState(1);
  const [niches, setNiches] = useState<string[]>([]);
  const [leadType, setLeadType] = useState<LeadType>("looking");
  const [areas, setAreas] = useState<string[]>([]);
  const [areasOpen, setAreasOpen] = useState(false);
  const [temperature, setTemperature] = useState<Temperature>("hot_warm");
  const [emailOn, setEmailOn] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Restore a draft so a refresh does not lose the answers. Anything unknown or old is ignored.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.niches)) setNiches(d.niches);
        if (d.leadType) setLeadType(d.leadType);
        if (Array.isArray(d.areas)) {
          const kept = d.areas.filter((a: string) => AREAS.includes(a));
          setAreas(kept);
          if (kept.length > 0) setAreasOpen(true);
        }
        if (TEMPERATURES.some((t) => t.value === d.temperature)) setTemperature(d.temperature);
        if (typeof d.emailOn === "boolean") setEmailOn(d.emailOn);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        KEY,
        JSON.stringify({ niches, leadType, areas, temperature, emailOn })
      );
    } catch {}
  }, [niches, leadType, areas, temperature, emailOn]);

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
    setError("");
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
      setError("Pick at least one niche to continue.");
      window.scrollTo({ top: 0 });
      return;
    }
    if (!isLoaded || !user) {
      setError("We are still loading your account. Wait a moment and tap Finish again.");
      return;
    }

    setSaving(true);
    setError("");
    const userId = user.id;
    const email = user.primaryEmailAddress?.emailAddress ?? null;

    try {
      // 1. Profile first: alert_preferences points to it.
      const profile = await supabase.from("profiles").upsert(
        {
          user_id: userId,
          email,
          niches,
          city: SITE.city,
          neighborhoods: areas,
          lead_type: leadType,
          temperature,
          window_days: WINDOW_DAYS,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      if (profile.error) throw profile.error;

      // 2. Email alerts. The in-app alert has no row: it is always on.
      if (emailOn && email) {
        const alert = await supabase.from("alert_preferences").upsert(
          {
            user_id: userId,
            channel: "email",
            destination: email,
            enabled: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,channel" }
        );
        if (alert.error) throw alert.error;
      } else {
        // Email turned off (for example on a second run): switch an old row off.
        const off = await supabase
          .from("alert_preferences")
          .update({ enabled: false, updated_at: new Date().toISOString() })
          .eq("user_id", userId)
          .eq("channel", "email");
        if (off.error) throw off.error;
      }

      // 3. Only now mark onboarding as done, so a failed save never leaves a half-finished profile marked complete.
      const done = await supabase
        .from("profiles")
        .update({ onboarding_completed: true, updated_at: new Date().toISOString() })
        .eq("user_id", userId);
      if (done.error) throw done.error;

      try {
        sessionStorage.removeItem(KEY);
      } catch {}
      router.push("/dashboard");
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
            <h1 id="q-temp" className="wizard-q">Which leads should alert you?</h1>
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

          <section aria-labelledby="q-alerts" style={{ marginTop: 36 }}>
            <h2 id="q-alerts" className="wizard-q2">Where should alerts go?</h2>
            <p className="app-sub">You are always notified inside LeadNest. You can also get each alert in your favorite place.</p>
            <div className="choice-list" role="group" aria-labelledby="q-alerts">
              <div className="choice choice-on choice-fixed">
                <span className="checkbox" aria-hidden="true"><Icon name="check" size={14} /></span>
                <span>
                  <span className="choice-title">
                    <strong>In the LeadNest app</strong>
                    <span className="badge badge-hot">Always on</span>
                  </span>
                  <span className="choice-text">Every matching lead shows in your dashboard with a notification.</span>
                </span>
              </div>
              <button
                type="button"
                role="checkbox"
                aria-checked={emailOn}
                className={`choice${emailOn ? " choice-on" : ""}`}
                onClick={() => setEmailOn((v) => !v)}
              >
                <span className="checkbox" aria-hidden="true">{emailOn ? <Icon name="check" size={14} /> : null}</span>
                <span>
                  <strong>Email</strong>
                  <span className="choice-text">Sent to the email on your account.</span>
                </span>
              </button>
              {(["WhatsApp", "Telegram"] as const).map((c) => (
                <div key={c} className="choice choice-soon" aria-disabled="true">
                  <span className="checkbox" aria-hidden="true" />
                  <span>
                    <span className="choice-title">
                      <strong>{c}</strong>
                      <span className="badge badge-cold">Coming soon</span>
                    </span>
                    <span className="choice-text">We will tell you when it is ready.</span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          {error ? <p className="form-error" role="alert">{error}</p> : null}
        </>
      )}

      <div className="wizard-actions">
        {step > 1 ? (
          <button type="button" className="btn btn-outline btn-lg" onClick={back} disabled={saving}>Back</button>
        ) : null}
        {step < TOTAL ? (
          <button type="button" className="btn btn-lg" onClick={next}>Continue</button>
        ) : (
          <button type="button" className="btn btn-lg" onClick={finish} disabled={saving}>
            {saving ? "Saving..." : "Finish"}
          </button>
        )}
      </div>
    </div>
  );
}
