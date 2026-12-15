"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminId } from "@/lib/admin";

// Feature 101: Delete account. The person types DELETE, then this runs on the server for the signed-in user only.
// The user id comes from the session, never from the browser. The owner account (ADMIN_USER_IDS) cannot be deleted here.
// Order: the person's rows first (nothing is left behind), then the Clerk sign-in. If the rows fail, the sign-in is kept so the person can try again.
// saved_leads and alert_preferences also cascade from profiles; they are deleted by name anyway so the order does not matter.

export type DeleteResult = { ok: true } | { ok: false; error: string };

// Tables that hold one person's rows, keyed by user_id. The first two may not exist if a migration was never applied: that is fine.
const TABLES: { name: string; optional: boolean }[] = [
  { name: "hidden_leads", optional: true },
  { name: "pro_waitlist", optional: true },
  { name: "saved_leads", optional: false },
  { name: "alert_preferences", optional: false },
  { name: "profiles", optional: false },
];

// 42P01 = Postgres "table does not exist", PGRST205 = PostgREST "table not in the schema cache".
const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

export async function deleteAccount(confirm: string): Promise<DeleteResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };
  if (isAdminId(userId)) return { ok: false, error: "The owner account cannot be deleted here." };
  if (typeof confirm !== "string" || confirm.trim().toUpperCase() !== "DELETE") {
    return { ok: false, error: "Type DELETE to confirm." };
  }

  try {
    const db = createAdminSupabase();
    for (const t of TABLES) {
      const r = await db.from(t.name).delete().eq("user_id", userId);
      if (r.error && !(t.optional && MISSING_TABLE.has(String(r.error.code)))) throw r.error;
    }
  } catch (e) {
    console.error("deleteAccount data failed", e);
    return { ok: false, error: "We could not delete your data. Nothing was closed. Please try again." };
  }

  try {
    const client = await clerkClient();
    await client.users.deleteUser(userId);
  } catch (e) {
    console.error("deleteAccount sign-in failed", e);
    return {
      ok: false,
      error: "Your data was deleted, but we could not close your sign-in. Tap Delete again, or contact us.",
    };
  }

  return { ok: true };
}
