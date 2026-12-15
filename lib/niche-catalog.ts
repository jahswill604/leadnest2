import { createAdminSupabase } from "@/lib/supabase/admin";
import { optionsFrom, type CatalogRow, type NicheOption } from "@/lib/niche-options";

// Feature 112 (Handoff 119): server side reads of the niche list. Uses the service key, because niche_catalog has no public policy.
// Never import this file in a client component.

export async function readCatalog(): Promise<CatalogRow[] | null> {
  try {
    const r = await createAdminSupabase().from("niche_catalog").select("name, text, icon, listed, ignored");
    if (r.error) {
      console.error("niche_catalog read failed", r.error);
      return null;
    }
    return (r.data ?? []) as CatalogRow[];
  } catch (e) {
    console.error("niche_catalog read failed", e);
    return null;
  }
}

// The niches a person may pick. `all` is true only for the owner with the "see every niche" switch on.
export async function getNicheOptions(all = false): Promise<NicheOption[]> {
  const rows = await readCatalog();
  let extra: string[] = [];
  if (all && rows && rows.length > 0) {
    try {
      const c = await createAdminSupabase().rpc("listing_niche_counts");
      if (!c.error) extra = ((c.data ?? []) as { niche: string }[]).map((r) => r.niche);
    } catch (e) {
      console.error("listing_niche_counts failed", e);
    }
  }
  return optionsFrom(rows, all, extra);
}
