"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "./Icon";
import "./onboarding-fields.css";
import "./onboarding-flow.css";
import { NICHES } from "@/lib/site";
import { checkAbout, checkText, type AboutField } from "@/lib/onboarding-fields";
import { saveName, saveAbout, continueFromPlan, saveNiches } from "@/app/onboarding/flow-actions";

// Feature 109b (Handoff 108, chunk 2): the new onboarding for people who have not finished it. FOUR steps, one thing per screen:
// 1 name, 2 about you (every answer needed, no skip), 3 choose plan, 4 niches (up to 3). A progress bar and a Back button are always there.
// Each step is saved on the server when the person taps Continue, so leaving and coming back returns to the same step.
// The old three step wizard (components/OnboardingWizard.tsx) is still used to EDIT answers from Settings once onboarding is finished.
// The screen only mirrors the rules. The server actions and the database check them again.
//
// Step 3 is a PLACEHOLDER in this chunk. The real plan screen (free trial card, Pro card, Paystack) is chunk 3.
// Until then a person who has not chosen a plan can not get past it (the server refuses), which is the intended rule.

const TOTAL = 4;

export type FlowInitial = {
  step: number;
  fullName: string;
  businessName: string;
  area: string;
  phone: string;
  instagram: string;
  x: string;
  facebook: string;
  tiktok: string;
  website: string;
  niches: string[];
  planChosen: boolean;
};

type Errors = Partial<Record<AboutField | "fullName" | "form", string>>;

export default function OnboardingFlow({ initial, maxNiches }: { initial: FlowInitial; maxNiches: number }) {
  const router = useRouter();
  const [step, setStep] = useState(Math.min(Math.max(initial.step, 1), TOTAL));
  const [fullName, setFullName] = useState(initial.fullName);
  const [about, setAbout] = useState({
    businessName: initial.businessName,
    area: initial.area,
    phone: initial.phone,
    instagram: initial.instagram,
    x: initial.x,
    facebook: initial.facebook,
    tiktok: initial.tiktok,
    website: initial.website,
  });
  const [niches, setNiches] = useState<string[]>(initial.niches.slice(0, maxNiches));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const limitText = maxNiches < 99 ? ` of ${maxNiches}` : "";
  const go = (n: number) => {
    setErrors({});
    setStep(n);
    window.scrollTo({ top: 0 });
  };

  const setField = (k: keyof typeof about) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setAbout((a) => ({ ...a, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined, links: undefined, form: undefined }));
  };

  const run = async (action: () => Promise<{ ok: true } | { ok: false; error: string; fields?: Errors }>, onOk: () => void) => {
    if (saving) return;
    setSaving(true);
    setErrors({});
    try {
      const r = await action();
      if (r.ok) onOk();
      else setErrors({ ...(r.fields ?? {}), form: r.fields ? undefined : r.error });
    } catch {
      setErrors({ form: "We could not save that. Check your connection and try again." });
    }
    setSaving(false);
  };

  const submitName = (e: React.FormEvent) => {
    e.preventDefault();
    const c = checkText(fullName, "your name");
    if (!c.ok) return setErrors({ fullName: c.error });
    run(() => saveName({ fullName }), () => go(2));
  };

  const submitAbout = (e: React.FormEvent) => {
    e.preventDefault();
    const c = checkAbout(about);
    if (!c.ok) return setErrors(c.errors);
    run(() => saveAbout(about), () => go(3));
  };

  const submitPlan = () => run(() => continueFromPlan(), () => go(4));

  const toggleNiche = (name: string) => {
    setErrors({});
    if (niches.includes(name)) return setNiches(niches.filter((n) => n !== name));
    if (niches.length >= maxNiches) {
      return setErrors({ form: `You can pick up to ${maxNiches}. Tap one you picked to remove it first.` });
    }
    setNiches([...niches, name]);
  };

  const finish = () => {
    if (niches.length === 0) return setErrors({ form: "Pick at least one niche to continue." });
    run(
      () => saveNiches({ niches }),
      () => {
        router.push("/dashboard");
        router.refresh();
      }
    );
  };

  const field = (
    k: keyof typeof about,
    label: string,
    props: { type?: string; inputMode?: "text" | "tel" | "url"; autoComplete?: string; placeholder?: string; hint?: string; optional?: boolean }
  ) => {
    const err = errors[k];
    const id = `f-${k}`;
    return (
      <div className="flow-field">
        <label className="flow-label" htmlFor={id}>
          {label}
          {props.optional ? <span className="flow-opt"> (optional)</span> : null}
        </label>
        <input
          id={id}
          className="flow-input"
          type={props.type ?? "text"}
          inputMode={props.inputMode}
          autoComplete={props.autoComplete ?? "off"}
          autoCapitalize="none"
          placeholder={props.placeholder}
          value={about[k]}
          onChange={setField(k)}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `${id}-e` : props.hint ? `${id}-h` : undefined}
        />
        {err ? <p id={`${id}-e`} className="flow-error" role="alert">{err}</p> : props.hint ? <p id={`${id}-h`} className="flow-hint">{props.hint}</p> : null}
      </div>
    );
  };

  return (
    <div className="wizard">
      <div className="wizard-progress">
        <span className="wizard-step">Step {step} of {TOTAL}</span>
        <div className="track" role="progressbar" aria-label="Setup progress" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step}>
          <div className="fill" style={{ width: `${(step / TOTAL) * 100}%` }} />
        </div>
      </div>

      {step === 1 ? (
        <form className="flow-form" onSubmit={submitName} noValidate>
          <h1 className="wizard-q">What is your name?</h1>
          <p className="app-sub">So we know who we are helping.</p>
          <div className="flow-field">
            <label className="flow-label" htmlFor="f-fullName">Your full name</label>
            <input
              id="f-fullName"
              className="flow-input"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setErrors({});
              }}
              autoComplete="name"
              aria-invalid={errors.fullName ? true : undefined}
              aria-describedby={errors.fullName ? "f-fullName-e" : undefined}
            />
            {errors.fullName ? <p id="f-fullName-e" className="flow-error" role="alert">{errors.fullName}</p> : null}
          </div>
          {errors.form ? <p className="form-error" role="alert">{errors.form}</p> : null}
          <div className="wizard-actions">
            <button type="submit" className="btn btn-lg" disabled={saving}>{saving ? "Saving..." : "Continue"}</button>
          </div>
        </form>
      ) : step === 2 ? (
        <form className="flow-form" onSubmit={submitAbout} noValidate>
          <h1 className="wizard-q">About you and your business</h1>
          <p className="app-sub">We need every answer here. It helps us match you with the right leads.</p>
          {field("businessName", "Business name", { autoComplete: "organization" })}
          {field("area", "Your city or area", { autoComplete: "address-level2", placeholder: "For example GRA, Port Harcourt" })}
          {field("phone", "Phone or WhatsApp number", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "0803 123 4567" })}

          <div className="flow-group">
            <h2>Where can people find you online?</h2>
            <p className="flow-hint">Add at least one. A username or a link both work.</p>
            {errors.links ? <p className="flow-error" role="alert">{errors.links}</p> : null}
            {field("instagram", "Instagram", { placeholder: "@yourbusiness", optional: true })}
            {field("x", "X", { placeholder: "@yourbusiness", optional: true })}
            {field("facebook", "Facebook", { placeholder: "Page name or link", optional: true })}
            {field("tiktok", "TikTok", { placeholder: "@yourbusiness", optional: true })}
            {field("website", "Website", { type: "url", inputMode: "url", placeholder: "yourbusiness.com", optional: true })}
          </div>

          {errors.form ? <p className="form-error" role="alert">{errors.form}</p> : null}
          <div className="wizard-actions">
            <button type="button" className="btn btn-outline btn-lg" onClick={() => go(1)} disabled={saving}>Back</button>
            <button type="submit" className="btn btn-lg" disabled={saving}>{saving ? "Saving..." : "Continue"}</button>
          </div>
        </form>
      ) : step === 3 ? (
        <section className="flow-form" aria-labelledby="q-plan">
          <h1 id="q-plan" className="wizard-q">Choose your plan</h1>
          {initial.planChosen ? (
            <div className="flow-box" role="status">
              <strong>Your plan is set.</strong>
              Tap Continue to choose your niches.
            </div>
          ) : (
            // Chunk 3 replaces this box with the free trial card ("Start 14-day free trial, no card needed") and the Pro card.
            <div className="flow-box" role="status">
              <strong>Pick the 14-day free trial or Pro.</strong>
              The plan cards are added in the next build. Nobody can pass this step without choosing one.
            </div>
          )}
          {errors.form ? <p className="form-error" role="alert">{errors.form}</p> : null}
          <div className="wizard-actions">
            <button type="button" className="btn btn-outline btn-lg" onClick={() => go(2)} disabled={saving}>Back</button>
            <button type="button" className="btn btn-lg" onClick={submitPlan} disabled={saving || !initial.planChosen}>
              {saving ? "Saving..." : "Continue"}
            </button>
          </div>
        </section>
      ) : (
        <section className="flow-form" aria-labelledby="q-niche">
          <h1 id="q-niche" className="wizard-q">What do you sell or offer?</h1>
          <p className="app-sub">{maxNiches < 99 ? `Pick up to ${maxNiches}. ` : "Pick one or more. "}You will only see leads that match.</p>
          <div className="pick-grid" role="group" aria-labelledby="q-niche">
            {NICHES.map((n) => {
              const on = niches.includes(n.name);
              return (
                <button type="button" key={n.name} className={`pick${on ? " pick-on" : ""}`} aria-pressed={on} onClick={() => toggleNiche(n.name)}>
                  <span className="pick-ico"><Icon name={on ? "check" : n.icon} size={20} /></span>
                  <span>{n.name}</span>
                </button>
              );
            })}
          </div>
          <p className={`flow-count${niches.length >= maxNiches ? " flow-count-full" : ""}`} aria-live="polite">
            {niches.length}{limitText} chosen
          </p>
          {errors.form ? <p className="form-error" role="alert">{errors.form}</p> : null}
          <div className="wizard-actions">
            <button type="button" className="btn btn-outline btn-lg" onClick={() => go(3)} disabled={saving}>Back</button>
            <button type="button" className="btn btn-lg" onClick={finish} disabled={saving || niches.length === 0}>
              {saving ? "Saving..." : "Finish"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
