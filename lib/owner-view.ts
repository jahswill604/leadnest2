import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminId } from "@/lib/admin";

// Feature 112 (Handoff 119): the owner's two switches. They only ever apply to the owner's own login (ADMIN_USER_IDS).
// Anyone else always gets both off, whatever is stored. A failed read also means both off.
export type OwnerView = { allNiches: boolean; allPlaces: boolean };
const OFF: OwnerView = { allNiches: false, allPlaces: false };

export async function getOwnerView(userId: string | null | undefined): Promise<OwnerView> {
  if (!userId || !isAdminId(userId)) return OFF;
  try {
    const r = await createAdminSupabase()
      .from("owner_view_switches")
      .select("see_all_niches, see_all_places")
      .eq("user_id", userId)
      .maybeSingle();
    if (r.error) {
      console.error("owner_view_switches read failed", r.error);
      return OFF;
    }
    return { allNiches: !!r.data?.see_all_niches, allPlaces: !!r.data?.see_all_places };
  } catch (e) {
    console.error("owner_view_switches read failed", e);
    return OFF;
  }
}
