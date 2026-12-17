// Feature 136: the one database read behind the public preview. SERVER ONLY (service key). Never import in a client component.
// It takes no input from the visitor, so nobody can widen the query. The answer is cached for 5 minutes, which also
// limits how often visitors can reach the database. Errors are thrown, so a failed read is never cached.
import { unstable_cache } from "next/cache";
import { readCatalog } from "./niche-catalog";
import { createAdminSupabase } from "./supabase/admin";
import { norm } from "./lead-view";
import { PREVIEW_COLUMNS, WINDOW_DAYS, pickPreviews, type PreviewCard, type PreviewRow } from "./public-preview";

async function readPreviews(): Promise<PreviewCard[]> {
  const db = createAdminSupabase();
  const [catalog, open] = await Promise.all([readCatalog(), db.from("open_locations").select("city")]);
  if (!catalog) throw new Error("niche list could not be read");
  if (open.error) throw new Error("open places could not be read");

  const niches = catalog.filter((c) => c.listed && !c.ignored).map((c) => c.name);
  const cities = ((open.data ?? []) as { city: string }[]).map((r) => r.city);
  if (niches.length === 0 || cities.length === 0) return [];

  const now = Date.now();
  // Filtered in the database, so leads from unlisted niches or closed cities can not push the eligible ones out.
  const { data, error } = await db
    .from("leads")
    .select(PREVIEW_COLUMNS)
    .eq("intent_status", "clear")
    .in("niche", niches)
    .in("city", cities)
    .gt("posted_at", new Date(now - WINDOW_DAYS * 86400000).toISOString())
    .order("posted_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("leads could not be read");

  return pickPreviews((data ?? []) as unknown as PreviewRow[], now, new Set(niches.map(norm)), new Set(cities.map(norm)));
}

export const getPublicPreviews = unstable_cache(readPreviews, ["public-preview-v1"], { revalidate: 300 });
