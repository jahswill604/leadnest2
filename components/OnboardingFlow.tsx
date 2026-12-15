"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import Icon from "./Icon";
import "./onboarding-fields.css";
import "./onboarding-flow.css";
import "./onboarding-plan.css";
import "./onboarding-location.css";
import type { NicheOption } from "@/lib/niche-options";
import { BUSINESS_DAYS, BUSINESS_PRICE_NAIRA, PRO_DAYS, PRO_NICHE_LIMIT, PRO_PRICE_NAIRA, TRIAL_DAYS } from "@/lib/plans";
import { BUSINESS_OPEN, PLAN_POINTS } from "@/lib/plan-copy";
import { checkAbout, checkText, type AboutField } from "@/lib/onboarding-fields";
import { NIGERIA_STATES, checkLocation, comingSoonNote, isStateOpen, openCities, type OpenLocation } from "@/lib/locations";
import { saveName, saveAbout, startTrial, continueFromPlan, saveNiches } from "@/app/onboarding/flow-actions";
import { startOnboardingProPayment, startOnboardingBusinessPayment } from "@/app/dashboard/settings/pay-actions";

// Feature 109b (Handoff 108, chunk 2): the new onboarding for people who have not finished it. FOUR steps, one thing per screen:
// 1 name, 2 about you (every answer needed, no skip), 3 choose plan, 4 niches (up to 3). A progress bar and a Back button are always there.
// Each step is saved on the server when the person taps Continue, so leaving and coming back returns to the same step.
// The old three step wizard (components/OnboardingWizard.tsx) is still used to EDIT answers from Settings once onboarding is finished.
// The screen only mirrors the rules. The server actions and the database check them again.
//
// Feature 109c: step 3 is the real plan screen. The free trial (the highlighted default, no card needed) and Pro (Paystack).
// The trial starts on the server (startTrial). Pro is only ever granted by the Paystack webhook, so after paying the person comes back here
// with ?pay=done and the screen waits, a few seconds at a time, until the database shows the plan was chosen, then moves to step 4.
// Feature 110c: a third card, Business (any number of niches). Feature 113 (110d) turned Business payments on (BUSINESS_OPEN).
// Feature 111 (Handoff 118): step 2 asks for the state and city with dropdowns (no typing, so no wrong spelling). Every state is listed, but only
// states with an open city can be picked; the rest are greyed out and say "coming soon". The owner (isOwner) can pick any state.

const TOTAL = 4;
const MAX_WAIT_CHECKS = 12; // every 2.5 seconds, so about 30 seconds

export type PayState = "done" | "unavailable" | "error" | null;

export type FlowInitial = {
  step: number;
  fullName: string;
  businessName: string;
  state: string;
  city: string;
  area: string;
  phone: string;
  instagram: string;
  x: string;
  facebook: string;
  tiktok: string;
  website: string;
  niches: string[];
  planChosen: boolean;
  pay: PayState;
};

type Errors = Partial<Record<AboutField | "fullName" | "form" | "state" | "city", string>>;

function payNoteFor(pay: PayState): string {
  if (pay === "unavailable") return "Payment is not available right now. You can start the free trial instead.";
  if (pay === "error") return "We could not start your payment. Try again, or start the free trial.";
  return "";
}

// The submit button of a payment form. It shows a short waiting text while Paystack is being opened.
function PayButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-outline btn-lg" disabled={pending}>
      {pending ? "Opening Paystack..." : label}
    </button>
  );
}

export default function OnboardingFlow({
  initial,
  maxNiches,
  openLocations,
  isOwner,
  niches: nicheOptions,
}: {
  initial: FlowInitial;
  maxNiches: number;
  openLocations: OpenLocation[];
  isOwner: boolean;
  niches: NicheOption[];
}) {
  const router = useRouter();
  const [step, setStep] = useState(Math.min(Math.max(initial.step, 1), TOTAL));
  const [fullName, setFullName] = useState(initial.fullName);
  const [about, setAbout] = useState({
    businessName: initial.businessName,
    state: initial.state,
    city: initial.city,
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
  // Whether a plan was chosen. Starts from the server and turns true when the trial starts or the payment shows up.
  const [chosen, setChosen] = useState(initial.planChosen);
  const [payNote, setPayNote] = useState(payNoteFor(initial.pay));
  const [checks, setChecks] = useState(0);
  const autoContinued = useRef(false);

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

  // Feature 111: choosing a state clears the city. When the state has exactly one open city (Port Harcourt today) it is filled in for the person.
  const onState = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const s = e.target.value;
    const list = openCities(openLocations, s);
    setAbout((a) => ({ ...a, state: s, city: list.length === 1 ? list[0] : "" }));
    setErrors((er) => ({ ...er, state: undefined, city: undefined, form: undefined }));
  };
  const onCity = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    setAbout((a) => ({ ...a, city: e.target.value }));
    setErrors((er) => ({ ...er, city: undefined, form: undefined }));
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

  // The server says a plan was chosen (for example after a page refresh): trust it.
  useEffect(() => {
    if (initial.planChosen) setChosen(true);
  }, [initial.planChosen]);

  // Back from Paystack but the webhook has not set Pro yet: ask the server again every 2.5 seconds, for about 30 seconds.
  const waiting = initial.pay === "done" && !chosen && step === 3;
  const gaveUp = checks >= MAX_WAIT_CHECKS;
  useEffect(() => {
    if (!waiting || gaveUp) return;
    const t = setInterval(() => {
      setChecks((n) => n + 1);
      router.refresh();
    }, 2500);
    return () => clearInterval(t);
  }, [waiting, gaveUp, router]);

  // Back from Paystack and the plan is confirmed: go straight on to step 4 (once).
  useEffect(() => {
    if (initial.pay !== "done" || !chosen || step !== 3 || autoContinued.current) return;
    autoContinued.current = true;
    run(() => continueFromPlan(), () => go(4));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.pay, chosen, step]);

  const submitName = (e: React.FormEvent) => {
    e.preventDefault();
    const c = checkText(fullName, "your name");
    if (!c.ok) return setErrors({ fullName: c.error });
    run(() => saveName({ fullName }), () => go(2));
  };

  const submitAbout = (e: React.FormEvent) => {
    e.preventDefault();
    const c = checkAbout(about);
    const l = checkLocation(about.state, about.city, openLocations, isOwner);
    if (!c.ok || !l.ok) {
      const found: Errors = c.ok ? {} : { ...c.errors };
      if (!l.ok) found[l.field] = l.error;
      return setErrors(found);
    }
    run(() => saveAbout(about), () => go(3));
  };

  const chooseTrial = () => {
    setPayNote("");
    run(() => startTrial(), () => {
      setChosen(true);
      go(4);
    });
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

  const price = PRO_PRICE_NAIRA.toLocaleString("en-US");
  const businessPrice = BUSINESS_PRICE_NAIRA.toLocaleString("en-US");
  const cityChoices = openCities(openLocations, about.state);
  const ownerTypesCity = isOwner && about.state !== "" && cityChoices.length === 0;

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

          <div className="flow-field">
            <label className="flow-label" htmlFor="f-state">Your state</label>
            <select
              id="f-state"
              className="flow-input flow-select"
              value={about.state}
              onChange={onState}
              aria-invalid={errors.state ? true : undefined}
              aria-describedby={errors.state ? "f-state-e" : "f-state-h"}
            >
              <option value="">Select your state</option>
              {NIGERIA_STATES.map((s) => {
                const isOpen = isStateOpen(openLocations, s);
                return (
                  <option key={s} value={s} disabled={!isOpen && !isOwner}>
                    {isOpen ? s : isOwner ? `${s} (not open to users yet)` : `${s} (coming soon)`}
                  </option>
                );
              })}
            </select>
            {errors.state ? (
              <p id="f-state-e" className="flow-error" role="alert">{errors.state}</p>
            ) : (
              <p id="f-state-h" className="flow-hint">
                {isOwner ? "Owner: you can pick any state. Other people can only pick open states." : comingSoonNote(openLocations)}
              </p>
            )}
          </div>

          <div className="flow-field">
            <label className="flow-label" htmlFor="f-city">Your city</label>
            {ownerTypesCity ? (
              <input
                id="f-city"
                className="flow-input"
                value={about.city}
                onChange={onCity}
                autoComplete="off"
                placeholder="Type the city"
                aria-invalid={errors.city ? true : undefined}
                aria-describedby={errors.city ? "f-city-e" : undefined}
              />
            ) : (
              <select
                id="f-city"
                className="flow-input flow-select"
                value={about.city}
                onChange={onCity}
                disabled={cityChoices.length === 0}
                aria-invalid={errors.city ? true : undefined}
                aria-describedby={errors.city ? "f-city-e" : undefined}
              >
                <option value="">{about.state ? "Select your city" : "Pick your state first"}</option>
                {cityChoices.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}
            {errors.city ? <p id="f-city-e" className="flow-error" role="alert">{errors.city}</p> : null}
          </div>

          {field("area", "Your area", { placeholder: "For example GRA or Trans Amadi" })}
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
          {chosen ? (
            <div className="flow-box" role="status">
              <strong>Your plan is set.</strong>
              Tap Continue to choose your niches.
            </div>
          ) : waiting ? (
            <div className="flow-box plan-wait" role="status" aria-live="polite">
              <strong>{gaveUp ? "Your payment is taking longer than usual." : "Confirming your payment..."}</strong>
              {gaveUp
                ? "It can take a minute to show. Tap Check again. If you were charged and it still does not show, contact us and we will fix it."
                : "This takes a few seconds. Please stay on this page."}
              {gaveUp ? (
                <div className="wizard-actions">
                  <button
                    type="button"
                    className="btn btn-lg"
                    onClick={() => {
                      setChecks(0);
                      router.refresh();
                    }}
                  >
                    Check again
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <p className="app-sub">Pick one to continue. You can upgrade at any time later.</p>
              <div className="plan-list">
                <div className="plan-card plan-card-main">
                  <span className="plan-tag">Recommended</span>
                  <h2>{TRIAL_DAYS}-day free trial</h2>
                  <p className="plan-price">Free <small>for {TRIAL_DAYS} days</small></p>
                  <ul className="plan-points">
                    <li>Everything in Pro</li>
                    <li>Follow up to {PRO_NICHE_LIMIT} niches</li>
                    <li>No card needed</li>
                  </ul>
                  <button type="button" className="btn btn-lg" onClick={chooseTrial} disabled={saving}>
                    {saving ? "Starting..." : `Start ${TRIAL_DAYS}-day free trial, no card needed`}
                  </button>
                </div>

                <div className="plan-card">
                  <h2>Pro</h2>
                  <p className="plan-price">₦{price} <small>for {PRO_DAYS} days</small></p>
                  <ul className="plan-points">
                    <li>Follow up to {PRO_NICHE_LIMIT} niches</li>
                    <li>Pay securely with Paystack</li>
                  </ul>
                  <form action={startOnboardingProPayment}>
                    <PayButton label="Pay for Pro" />
                  </form>
                </div>

                <div className="plan-card">
                  <h2>Business</h2>
                  <p className="plan-price">₦{businessPrice} <small>for {BUSINESS_DAYS} days</small></p>
                  <ul className="plan-points">
                    {PLAN_POINTS.business.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                  {BUSINESS_OPEN ? (
                    <form action={startOnboardingBusinessPayment}>
                      <PayButton label="Pay for Business" />
                    </form>
                  ) : (
                    <button type="button" className="btn btn-outline btn-lg" disabled>
                      Opens soon
                    </button>
                  )}
                </div>
              </div>
              {payNote ? <p className="form-error" role="alert">{payNote}</p> : null}
            </>
          )}
          {errors.form ? <p className="form-error" role="alert">{errors.form}</p> : null}
          <div className="wizard-actions">
            <button type="button" className="btn btn-outline btn-lg" onClick={() => go(2)} disabled={saving}>Back</button>
            {chosen ? (
              <button type="button" className="btn btn-lg" onClick={submitPlan} disabled={saving}>
                {saving ? "Saving..." : "Continue"}
              </button>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="flow-form" aria-labelledby="q-niche">
          <h1 id="q-niche" className="wizard-q">What do you sell or offer?</h1>
          <p className="app-sub">{maxNiches < 99 ? `Pick up to ${maxNiches}. ` : "Pick one or more. "}You will only see leads that match.</p>
          <div className="pick-grid" role="group" aria-labelledby="q-niche">
            {nicheOptions.map((n) => {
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
