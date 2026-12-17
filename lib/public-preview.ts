// Feature 136: the public lead preview on the home page. Pure functions, so they are tested.
//
// PRIVACY RULE: a public card has ONLY the fields in PreviewCard. The database read (public-preview-data.ts) selects only
// PREVIEW_COLUMNS, so contact, poster, source_url and id never leave the database for this page.
// post_text is read on the server for one thing only: leadIntent() picks one of a fixed list of headlines ("Looking to rent").
// No word of the post is ever copied to a card, because a name inside free text cannot be removed reliably.
import { leadIntent } from "./engine/lead-intent";
import { ago, effective, norm, type Temp } from "./lead-view";

export const PREVIEW_MAX = 3;

// Same window and quality rule as the signed-in feed (row level security + dashboard): 28 days, cold leads need a score of 50.
export const WINDOW_DAYS = 28;
export const MIN_COLD_SCORE = 50;

// The ONLY columns a public visitor's query may read.
export const PREVIEW_COLUMNS = "niche, area, city, posted_at, score, temperature, urgency, budget, intent_status, post_text";

export type PreviewRow = {
  niche: string | null;
  area: string | null;
  city: string | null;
  posted_at: string;
  score: number;
  temperature: string;
  urgency: string | null;
  budget: string | null;
  intent_status: string | null;
  post_text: string | null;
};

// The ONLY fields a public card has.
export type PreviewCard = {
  headline: string;
  niche: string;
  place: string;
  postedAt: string;
  temperature: Temp;
  score: number;
  summary: string;
};

export const PREVIEW_FIELDS = ["headline", "niche", "place", "postedAt", "temperature", "score", "summary"] as const;

const TEMPS: readonly string[] = ["hot", "warm", "cold"];

const has = (v: string | null | undefined) => !!v && v.trim() !== "" && norm(v) !== "notfound";
const clip = (s: string, n: number) => s.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

// A neighbourhood is shown only when it looks like a plain place name (no digits, handles, links or long text).
export function cleanArea(a: string | null | undefined): string {
  const t = clip(a ?? "", 40);
  if (!t || t.length > 30 || /[0-9@:/\\#]/.test(t)) return "";
  return t;
}

export function placeOf(area: string | null | undefined, city: string): string {
  const a = cleanArea(area);
  return a && norm(a) !== norm(city) ? `${a}, ${city}` : city;
}

export function summaryOf(row: Pick<PreviewRow, "budget" | "urgency">, niche: string, place: string): string {
  const parts = [`A public request in ${niche} from ${place}.`];
  if (has(row.budget)) parts.push("The post mentions a budget.");
  if (has(row.urgency)) parts.push("The person says it is urgent.");
  return parts.join(" ");
}

export function postedLabel(iso: string): string {
  const a = ago(iso);
  return a === "Just now" ? "Posted just now" : `Posted ${a}`;
}

// Is this row allowed on the public page? Mirrors the signed-in feed rules, plus the owner's listed niches and open cities.
export function isEligible(row: PreviewRow, now: number, listedNiches: ReadonlySet<string>, openCities: ReadonlySet<string>): boolean {
  if (!row || row.intent_status !== "clear") return false; // doubtful posts stay hidden
  const t = new Date(row.posted_at).getTime();
  if (!Number.isFinite(t)) return false; // no valid post date
  if (t > now + 3600000) return false; // a date in the future is not valid
  if (now - t >= WINDOW_DAYS * 86400000) return false; // older than the 28 day window
  if (!TEMPS.includes(row.temperature)) return false;
  if (typeof row.score !== "number" || !Number.isFinite(row.score) || row.score < 0 || row.score > 100) return false;
  if (!has(row.niche) || !listedNiches.has(norm(row.niche as string))) return false; // the owner decides which niches are public
  if (!has(row.city) || !openCities.has(norm(row.city as string))) return false; // and which cities are open
  // The database rule for signed-in users hides a stored cold lead below 50, whatever its age.
  if (row.temperature === "cold" && row.score < MIN_COLD_SCORE) return false;
  // Same cold rule as the feed: a cold lead is shown only when it scores 50 or more.
  if (effective({ posted_at: row.posted_at, temperature: row.temperature as Temp }) === "cold" && row.score < MIN_COLD_SCORE) return false;
  return true;
}

function toCard(row: PreviewRow): PreviewCard {
  const niche = clip(row.niche as string, 60);
  const place = placeOf(row.area, clip(row.city as string, 60));
  return {
    headline: leadIntent(row.post_text ?? "").headline,
    niche,
    place,
    postedAt: new Date(row.posted_at).toISOString(),
    temperature: effective({ posted_at: row.posted_at, temperature: row.temperature as Temp }),
    score: Math.round(row.score),
    summary: summaryOf(row, niche, place),
  };
}

// Up to three cards: newest first, a different niche on each card when possible. Never fills empty places.
export function pickPreviews(rows: readonly PreviewRow[], now: number, listedNiches: ReadonlySet<string>, openCities: ReadonlySet<string>): PreviewCard[] {
  const ok = rows
    .filter((r) => isEligible(r, now, listedNiches, openCities))
    .sort((a, b) => new Date(b.posted_at).getTime() - new Date(a.posted_at).getTime());
  const seen = new Set<string>();
  const first: PreviewRow[] = [];
  const rest: PreviewRow[] = [];
  for (const r of ok) {
    const k = norm(r.niche as string);
    if (seen.has(k)) rest.push(r);
    else {
      seen.add(k);
      first.push(r);
    }
  }
  return [...first, ...rest].slice(0, PREVIEW_MAX).map(toCard);
}
