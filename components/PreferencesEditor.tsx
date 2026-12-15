"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "./Icon";
import "./onboarding-fields.css";
import "./settings-101.css";
import "./onboarding-flow.css";
import "./onboarding-location.css";
import { AREAS, SITE } from "@/lib/site";
import type { NicheOption } from "@/lib/niche-options";
import { savePreferences } from "@/app/dashboard/settings/preferences-actions";
import type { PreferencesInput, Temperature } from "@/lib/niche-settings";

// Feature 109e (Handoff 108, chunk 5): ONE page to edit lead preferences from Settings. It replaces the old three step wizard in editing mode.
// Same owner rules as before: users choose only hot, or hot and warm; the freshness window is fixed at 28 days; the city is fixed;
// neighborhoods sit in a fold that is closed unless some are chosen. Free includes 1 niche (a second tap opens the "Free includes 1 niche" panel,
// and the last niche can not be removed); trial or paid Pro up to 3. The screen only mirrors the limit: the server action and the database check it again.
// Feature 110b: Business and the owner can pick any number (the page sends 99 for "any number"), so the words change for them.
const WINDOW_DAYS = 28;

const TEMPERATURES: { value: Temperature; title: string; text: string }[] = [
  { value: "hot_warm", title: "Hot and warm", text: "Strong and promising requests. Recommended." },
  { value: "hot", title: "Hot only", text: "Only the strongest and freshest requests, so you see fewer leads." },
];

export default function PreferencesEditor({
  initial,
  maxNiches,
  options,
  places,
  city: savedCity,
}: {
  initial: PreferencesInput;
  maxNiches: number;
  options: NicheOption[];
  places: { state: string; city: string }[];
  city: string;
}) {
  const router = useRouter();
  const single = maxNiches === 1;
  const unlimited = maxNiches >= 99;

  const [niches, setNiches] = useState<string[]>(initial.niches);
  // The niche a free person tapped while already following one. Null = no panel.
  const [locked, setLocked] = useState<string | null>(null);
  const [areas, setAreas] = useState<string[]>(initial.areas);
  const [areasOpen, setAreasOpen] = useState(initial.areas.length > 0);
  const [temperature, setTemperature] = useState<Temperature>(initial.temperature);
  const [error, setError] = useState("");
  const [city, setCity] = useState(savedCity);
  const [saving, setSaving] = useState(false);

  const toggle = (name: string) => {
    setError("");
    // Tapping a chosen niche again removes it, but never the last one.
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
    if (!single && niches.length >= maxNiches) {
      setLocked(null);
      setError(`Your plan includes up to ${maxNiches} niches. Tap one you picked to remove it first.`);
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

  const save = async () => {
    if (saving) return;
    if (niches.length === 0) {
      setError("Pick at least one niche to continue.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await savePreferences({ niches, areas, temperature }, city === savedCity ? undefined : city);
      if (!result.ok) {
        setError(result.error);
        setSaving(false);
        return;
      }
      router.push("/dashboard/settings");
      router.refresh();
    } catch {
      setError("We could not save your changes. Check your connection and tap Save again.");
      setSaving(false);
    }
  };

  return (
    <div className="wizard">
      <section aria-labelledby="q-niche">
        <h1 id="q-niche" className="wizard-q">What do you sell or offer?</h1>
        <p className="app-sub">
          {single
            ? "Pick the one niche you want leads for. More niches come with Pro."
            : unlimited
              ? "Pick as many as you like. You will only see leads that match."
              : `Pick up to ${maxNiches}. You will only see leads that match.`}
        </p>
        <div className="pick-grid" role="group" aria-labelledby="q-niche">
          {options.map((n) => {
            const on = niches.includes(n.name);
            return (
              <button type="button" key={n.name} className={`pick${on ? " pick-on" : ""}`} aria-pressed={on} onClick={() => toggle(n.name)}>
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
              <Link className="btn btn-outline btn-lg" href="/dashboard/settings#plan">See Pro</Link>
              <button type="button" className="niche-lock-keep" onClick={() => setLocked(null)}>Keep {niches[0]}</button>
            </div>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="q-city" style={{ marginTop: 36 }}>
        <h2 id="q-city" className="wizard-q2">Where do you want leads from?</h2>
        {places.length > 1 ? (
          <select className="flow-input flow-select" aria-labelledby="q-city" value={city} onChange={(e) => setCity(e.target.value)}>
            {places.map((x) => (
              <option key={`${x.state}-${x.city}`} value={x.city}>{x.city}, {x.state}</option>
            ))}
          </select>
        ) : (
          <div className="choice-list">
            <div className="choice choice-on choice-fixed">
              <span className="radio" aria-hidden="true" />
              <span>
                <strong>{city}, Nigeria</strong>
                <span className="choice-text">Every lead is checked to be in this city. More cities will follow.</span>
              </span>
            </div>
          </div>
        )}
      </section>

      {city !== SITE.city ? null : (
      <details className="fold" open={areasOpen} onToggle={(e) => setAreasOpen(e.currentTarget.open)}>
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
                <button type="button" key={a} className={`pick${on ? " pick-on" : ""}`} aria-pressed={on} onClick={() => toggleArea(a)}>
                  <span className="pick-ico">{on ? <Icon name="check" size={20} /> : null}</span>
                  <span>{a}</span>
                </button>
              );
            })}
          </div>
        </div>
      </details>
      )}

      <section aria-labelledby="q-temp" style={{ marginTop: 36 }}>
        <h2 id="q-temp" className="wizard-q2">How strong should your leads be?</h2>
        <p className="app-sub">Every lead is scored from 0 to 100. Weak leads (below 50) are never shown.</p>
        <div className="choice-list" role="radiogroup" aria-labelledby="q-temp">
          {TEMPERATURES.map((t) => {
            const on = temperature === t.value;
            return (
              <button type="button" key={t.value} role="radio" aria-checked={on} className={`choice${on ? " choice-on" : ""}`} onClick={() => setTemperature(t.value)}>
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

      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="wizard-actions">
        <Link className="btn btn-outline btn-lg" href="/dashboard/settings">Cancel</Link>
        <button type="button" className="btn btn-lg" onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </div>
  );
}
