// Feature 109b: checks for the onboarding answers. Pure functions, no database, so they can be tested.
// The server actions (app/onboarding/flow-actions.ts) run these; the screen runs the same ones to give the message early.
// The database has its own limits too (length checks, and the step 5 check), so this is never the only lock.

export type SocialKind = "instagram" | "x" | "facebook" | "tiktok";

export const MAX_TEXT = 120;
export const MAX_URL = 300;

const HOSTS: Record<SocialKind, string[]> = {
  instagram: ["instagram.com"],
  x: ["x.com", "twitter.com"],
  facebook: ["facebook.com", "fb.com"],
  tiktok: ["tiktok.com"],
};

const HANDLE: Record<SocialKind, RegExp> = {
  instagram: /^[A-Za-z0-9._]{1,30}$/,
  x: /^[A-Za-z0-9_]{1,15}$/,
  facebook: /^[A-Za-z0-9.]{3,50}$/,
  tiktok: /^[A-Za-z0-9._]{2,24}$/,
};

const LABEL: Record<SocialKind, string> = {
  instagram: "Instagram",
  x: "X",
  facebook: "Facebook",
  tiktok: "TikTok",
};

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string };

const clean = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

// A required piece of text: 2 to 120 characters, spaces tidied.
export function checkText(v: unknown, what: string): Checked<string> {
  const t = clean(v);
  if (t.length < 2) return { ok: false, error: `Please enter ${what}.` };
  if (t.length > MAX_TEXT) return { ok: false, error: `${what[0].toUpperCase()}${what.slice(1)} is too long (most ${MAX_TEXT} letters).` };
  return { ok: true, value: t };
}

// A phone or WhatsApp number: 7 to 15 digits, with an optional leading +. Saved as the + and digits only.
export function checkPhone(v: unknown): Checked<string> {
  const raw = clean(v);
  if (!/^[+\d(][\d\s\-().]*$/.test(raw)) return { ok: false, error: "Enter your phone or WhatsApp number, for example 0803 123 4567." };
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return { ok: false, error: "That number looks too short or too long. Check it and try again." };
  return { ok: true, value: (raw.startsWith("+") ? "+" : "") + digits };
}

function parseUrl(input: string): URL | null {
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(input) ? input : `https://${input}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u;
  } catch {
    return null;
  }
}

// A social account: empty is fine (returns null). Accepts @name, name or a link to the right site. Saved as a full https link.
export function checkSocial(kind: SocialKind, v: unknown): Checked<string | null> {
  const raw = clean(v);
  if (!raw) return { ok: true, value: null };
  const bad = { ok: false as const, error: `Enter your ${LABEL[kind]} username or link, or leave it empty.` };
  if (/\s/.test(raw)) return bad;

  const looksLikeLink = raw.includes("/") || raw.includes(".") && HOSTS[kind].some((h) => raw.toLowerCase().includes(h));
  if (looksLikeLink) {
    const u = parseUrl(raw);
    if (!u) return bad;
    const host = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
    if (!HOSTS[kind].some((h) => host === h)) return bad;
    const first = u.pathname.split("/").filter(Boolean)[0]?.replace(/^@/, "") ?? "";
    if (!first) return bad;
    const out = `https://${host}${u.pathname.replace(/\/+$/, "")}`;
    if (out.length > MAX_URL) return bad;
    return { ok: true, value: out };
  }

  const handle = raw.replace(/^@/, "");
  if (!HANDLE[kind].test(handle)) return bad;
  const url =
    kind === "instagram" ? `https://instagram.com/${handle}`
    : kind === "x" ? `https://x.com/${handle}`
    : kind === "facebook" ? `https://facebook.com/${handle}`
    : `https://tiktok.com/@${handle}`;
  return { ok: true, value: url };
}

// A website: empty is fine (returns null). A missing https:// is added.
export function checkWebsite(v: unknown): Checked<string | null> {
  const raw = clean(v);
  if (!raw) return { ok: true, value: null };
  const bad = { ok: false as const, error: "Enter your website, for example mybusiness.com, or leave it empty." };
  if (/\s/.test(raw)) return bad;
  const u = parseUrl(raw);
  if (!u) return bad;
  const host = u.hostname.toLowerCase();
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(host)) return bad;
  const out = `${u.protocol}//${host}${u.pathname === "/" ? "" : u.pathname.replace(/\/+$/, "")}${u.search}`;
  if (out.length > MAX_URL) return bad;
  return { ok: true, value: out };
}

export type AboutInput = {
  businessName?: unknown;
  area?: unknown;
  phone?: unknown;
  instagram?: unknown;
  x?: unknown;
  facebook?: unknown;
  tiktok?: unknown;
  website?: unknown;
};

export type AboutValues = {
  businessName: string;
  area: string;
  phone: string;
  instagram: string | null;
  x: string | null;
  facebook: string | null;
  tiktok: string | null;
  website: string | null;
};

export type AboutField = keyof AboutInput | "links";
export type AboutResult = { ok: true; values: AboutValues } | { ok: false; errors: Partial<Record<AboutField, string>> };

// Step 2: business name and phone are required; the area is optional; the five links are each optional, but at least one is needed.
export function checkAbout(input: AboutInput): AboutResult {
  const errors: Partial<Record<AboutField, string>> = {};
  const businessName = checkText(input.businessName, "your business name");
  if (!businessName.ok) errors.businessName = businessName.error;
  // The area is optional: empty is fine, anything typed is still checked.
  const area: Checked<string> = clean(input.area) === "" ? { ok: true, value: "" } : checkText(input.area, "your city or area");
  if (!area.ok) errors.area = area.error;
  const phone = checkPhone(input.phone);
  if (!phone.ok) errors.phone = phone.error;

  const instagram = checkSocial("instagram", input.instagram);
  if (!instagram.ok) errors.instagram = instagram.error;
  const x = checkSocial("x", input.x);
  if (!x.ok) errors.x = x.error;
  const facebook = checkSocial("facebook", input.facebook);
  if (!facebook.ok) errors.facebook = facebook.error;
  const tiktok = checkSocial("tiktok", input.tiktok);
  if (!tiktok.ok) errors.tiktok = tiktok.error;
  const website = checkWebsite(input.website);
  if (!website.ok) errors.website = website.error;

  if (instagram.ok && x.ok && facebook.ok && tiktok.ok && website.ok) {
    if (!instagram.value && !x.value && !facebook.value && !tiktok.value && !website.value) {
      errors.links = "Add at least one social account or your website.";
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  if (!businessName.ok || !area.ok || !phone.ok || !instagram.ok || !x.ok || !facebook.ok || !tiktok.ok || !website.ok) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    values: {
      businessName: businessName.value,
      area: area.value,
      phone: phone.value,
      instagram: instagram.value,
      x: x.value,
      facebook: facebook.value,
      tiktok: tiktok.value,
      website: website.value,
    },
  };
}
