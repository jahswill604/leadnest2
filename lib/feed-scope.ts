// Feature 113: which city and which niches the dashboard shows. Pure functions, so they are tested.
import { norm } from "./lead-view";
import type { CatalogRow } from "./niche-options";

// The person's own city, but only while it is listed. Otherwise the old lead city (Port Harcourt).
export function feedCity(businessCity: string | null | undefined, profileCity: string | null | undefined, listed: readonly string[]): string {
  const own = listed.find((c) => norm(c) === norm(businessCity ?? ""));
  return own ?? (profileCity || "Port Harcourt");
}

// The niches to show. null = every niche (the owner's "see every niche" switch).
// Otherwise the picked niches, minus any the owner has unlisted or ignored. If the list can not be read, the picked niches stay.
export function feedNiches(picked: readonly string[], catalog: CatalogRow[] | null, all: boolean): string[] | null {
  if (all) return null;
  if (!catalog || catalog.length === 0) return [...picked];
  const listed = new Set(catalog.filter((r) => r.listed).map((r) => norm(r.name)));
  return picked.filter((n) => listed.has(norm(n)));
}
