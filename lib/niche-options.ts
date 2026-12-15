// Feature 112 (Handoff 119): which niches a person can pick. Pure functions, no database, so they can be tested.
// The owner lists, unlists or ignores niches on the admin Listing page (table niche_catalog). If the table can not be read,
// the 9 niches from lib/site.ts are used, so the app never ends up with an empty list because of a read error.
import { NICHES } from "./site";
import type { IconName } from "@/components/Icon";

export type NicheOption = { name: string; text: string; icon: IconName };
export type CatalogRow = { name: string; text?: string | null; icon?: string | null; listed: boolean; ignored: boolean };

const KNOWN_ICONS = new Set<string>(NICHES.map((n) => n.icon));

// A niche added by the owner has no picture of its own yet, so it gets the briefcase. Unknown names fall back to it too.
export function toIcon(v: unknown): IconName {
  return (typeof v === "string" && KNOWN_ICONS.has(v) ? v : "briefcase") as IconName;
}

const FALLBACK: NicheOption[] = NICHES.map((n) => ({ name: n.name, text: n.text, icon: n.icon }));
const ORDER = new Map(NICHES.map((n, i) => [n.name, i]));

// all = false: only LISTED niches (what the public sees).
// all = true: every niche that is not ignored (the owner's "see every niche" switch), plus `extra` niche names the engine found that have no row yet.
export function optionsFrom(rows: CatalogRow[] | null | undefined, all: boolean, extra: string[] = []): NicheOption[] {
  if (!rows || rows.length === 0) return FALLBACK;
  const have = new Set(rows.map((r) => r.name));
  const fromRows = rows
    .filter((r) => (all ? !r.ignored : r.listed))
    .map((r) => ({ name: r.name, text: r.text?.trim() || `Leads for ${r.name}.`, icon: toIcon(r.icon) }));
  const fromExtra = all
    ? extra.filter((n) => n && !have.has(n)).map((n) => ({ name: n, text: `Leads for ${n}.`, icon: toIcon(null) }))
    : [];
  return [...fromRows, ...fromExtra].sort(
    (a, b) => (ORDER.get(a.name) ?? 999) - (ORDER.get(b.name) ?? 999) || a.name.localeCompare(b.name)
  );
}

export function ignoredNames(rows: CatalogRow[] | null | undefined): string[] {
  return (rows ?? []).filter((r) => r.ignored).map((r) => r.name);
}
