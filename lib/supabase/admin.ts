import { createClient } from "@supabase/supabase-js";

/**
 * Admin client that bypasses row level security.
 * ONLY use this on the server (the daily lead job). Never import it in a
 * Client Component, and never expose SUPABASE_SERVICE_ROLE_KEY in the browser.
 */
export function createAdminSupabase() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }

  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
