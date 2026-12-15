"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { STATUSES } from "@/lib/lead-view";

// Save, un-save and track a lead. Rows live in `saved_leads` (one per person and lead). Row level security means a person
// can only ever touch their own rows; the user id is also set from the signed-in session here, never from the browser.
// Feature 100: markContacted (tapping Call, WhatsApp or the profile button), hideLead and unhideLead (table `hidden_leads`).

export type ActionResult = { ok: true } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Who = { ok: true; userId: string } | { ok: false; error: string };

async function who(leadId: string): Promise<Who> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "Your session has ended. Please sign in again." };
  if (typeof leadId !== "string" || !UUID.test(leadId)) return { ok: false, error: "That lead could not be found." };
  return { ok: true, userId };
}

export async function setSaved(leadId: string, save: boolean): Promise<ActionResult> {
  const w = await who(leadId);
  if (!w.ok) return { ok: false, error: w.error };
  const supabase = await createServerSupabase();
  try {
    if (save) {
      // Do nothing if it is already saved, so a double tap never resets its status.
      const r = await supabase
        .from("saved_leads")
        .upsert({ user_id: w.userId, lead_id: leadId, status: "saved" }, { onConflict: "user_id,lead_id", ignoreDuplicates: true });
      if (r.error) throw r.error;
    } else {
      const r = await supabase.from("saved_leads").delete().eq("user_id", w.userId).eq("lead_id", leadId);
      if (r.error) throw r.error;
    }
    revalidatePath("/dashboard", "layout");
    return { ok: true };
  } catch (e) {
    console.error("setSaved failed", e);
    return { ok: false, error: "We could not update your saved leads. Please try again." };
  }
}

export async function setLeadStatus(leadId: string, status: string): Promise<ActionResult> {
  const w = await who(leadId);
  if (!w.ok) return { ok: false, error: w.error };
  if (!(STATUSES as readonly string[]).includes(status)) return { ok: false, error: "That status is not valid." };
  const supabase = await createServerSupabase();
  try {
    const r = await supabase
      .from("saved_leads")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("user_id", w.userId)
      .eq("lead_id", leadId);
    if (r.error) throw r.error;
    revalidatePath("/dashboard/saved");
    return { ok: true };
  } catch (e) {
    console.error("setLeadStatus failed", e);
    return { ok: false, error: "We could not update the status. Please try again." };
  }
}

// Feature 100: the person tapped Call, WhatsApp or the profile button. The lead becomes Contacted (it also appears in Saved).
// A lead that is already won or lost keeps that status; a saved one becomes contacted.
export async function markContacted(leadId: string): Promise<ActionResult> {
  const w = await who(leadId);
  if (!w.ok) return { ok: false, error: w.error };
  const supabase = await createServerSupabase();
  try {
    const ins = await supabase
      .from("saved_leads")
      .upsert({ user_id: w.userId, lead_id: leadId, status: "contacted" }, { onConflict: "user_id,lead_id", ignoreDuplicates: true });
    if (ins.error) throw ins.error;
    const upd = await supabase
      .from("saved_leads")
      .update({ status: "contacted", updated_at: new Date().toISOString() })
      .eq("user_id", w.userId)
      .eq("lead_id", leadId)
      .eq("status", "saved");
    if (upd.error) throw upd.error;
    revalidatePath("/dashboard/saved");
    return { ok: true };
  } catch (e) {
    console.error("markContacted failed", e);
    return { ok: false, error: "We could not mark it as contacted." };
  }
}

// Feature 100: "Not relevant, hide this lead" and its Undo. The feed leaves out hidden leads for this person only.
export async function hideLead(leadId: string): Promise<ActionResult> {
  const w = await who(leadId);
  if (!w.ok) return { ok: false, error: w.error };
  const supabase = await createServerSupabase();
  try {
    const r = await supabase
      .from("hidden_leads")
      .upsert({ user_id: w.userId, lead_id: leadId }, { onConflict: "user_id,lead_id", ignoreDuplicates: true });
    if (r.error) throw r.error;
    return { ok: true };
  } catch (e) {
    console.error("hideLead failed", e);
    return { ok: false, error: "We could not hide that lead. Please try again." };
  }
}

export async function unhideLead(leadId: string): Promise<ActionResult> {
  const w = await who(leadId);
  if (!w.ok) return { ok: false, error: w.error };
  const supabase = await createServerSupabase();
  try {
    const r = await supabase.from("hidden_leads").delete().eq("user_id", w.userId).eq("lead_id", leadId);
    if (r.error) throw r.error;
    return { ok: true };
  } catch (e) {
    console.error("unhideLead failed", e);
    return { ok: false, error: "We could not undo that. Please try again." };
  }
}
