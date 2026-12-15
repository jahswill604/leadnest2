"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";

// Feature 099a: "Notify me" for Pro. Pro cannot be bought yet, so this only saves interest (table pro_waitlist).
// The user id comes from the Clerk session, never from the browser.
export type InterestResult = { ok: true; on: boolean } | { ok: false; error: string };

export async function setProInterest(on: boolean): Promise<InterestResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };

  const supabase = await createServerSupabase();
  try {
    if (on) {
      let email: string | null = null;
      try {
        email = (await currentUser())?.primaryEmailAddress?.emailAddress ?? null;
      } catch {}
      const res = await supabase.from("pro_waitlist").insert({ user_id: userId, email });
      // 23505 = already on the list, which is fine.
      if (res.error && res.error.code !== "23505") throw res.error;
    } else {
      const res = await supabase.from("pro_waitlist").delete().eq("user_id", userId);
      if (res.error) throw res.error;
    }
    return { ok: true, on };
  } catch (e) {
    console.error("setProInterest failed", e);
    return { ok: false, error: "Could not save. Please try again." };
  }
}
