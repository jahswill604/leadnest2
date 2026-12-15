import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { validSignature, verifyTransaction } from "@/lib/paystack";
import { applyPayment, paidPlan, priceKobo } from "@/lib/billing";

// Feature 105: Paystack webhook. This is the ONLY place an account is switched to Pro or Business.
// 1. The signature must match (so the call really came from Paystack).
// 2. We ask Paystack again for the payment (so we do not trust the body alone).
// 3. The amount, currency and status must be right.
// 4. Each payment reference is applied once.
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = await req.text();

  let signatureOk = false;
  try {
    signatureOk = validSignature(raw, req.headers.get("x-paystack-signature"));
  } catch (e) {
    console.error("paystack webhook: key missing", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  if (!signatureOk) return NextResponse.json({ ok: false }, { status: 401 });

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // Other events are fine to ignore. Answer 200 so Paystack stops sending them.
  if (event.event !== "charge.success") return NextResponse.json({ ok: true, ignored: true });
  const reference = event.data?.reference;
  if (!reference) return NextResponse.json({ ok: false }, { status: 400 });

  try {
    const check = await verifyTransaction(reference);
    const tx = check.data;
    const userId = tx?.metadata?.user_id;
    // The plan bought is read from the payment as Paystack reports it, and the amount must cover that plan's price.
    const bought = paidPlan(tx?.metadata?.plan);
    if (!check.status || tx?.status !== "success" || tx.currency !== "NGN" || tx.amount < priceKobo(bought) || !userId) {
      console.error("paystack webhook: payment not accepted", reference);
      return NextResponse.json({ ok: true, accepted: false });
    }

    const db = createAdminSupabase();

    // Claim the reference. If it already exists and was applied, we are done.
    const claim = await db
      .from("payments")
      .insert({ reference, user_id: userId, plan: bought, amount_kobo: tx.amount, currency: tx.currency });
    if (claim.error) {
      if (claim.error.code !== "23505") throw claim.error;
      const { data: old } = await db.from("payments").select("status").eq("reference", reference).maybeSingle();
      if (old?.status === "applied") return NextResponse.json({ ok: true, duplicate: true });
    }

    // The paid days are added after any time still left (lib/billing.ts).
    const { data: prof, error: readErr } = await db
      .from("profiles")
      .select("plan,plan_expires_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (readErr) throw readErr;
    if (!prof) {
      // No profile yet (onboarding not finished). Keep the payment as pending and let Paystack retry.
      console.error("paystack webhook: no profile for payer", reference);
      return NextResponse.json({ ok: false }, { status: 500 });
    }

    const next = applyPayment({ plan: prof.plan, expiresAt: prof.plan_expires_at }, bought);

    const upd = await db.from("profiles").update({ plan: next.plan, plan_expires_at: next.expiresAt }).eq("user_id", userId);
    if (upd.error) throw upd.error;

    const done = await db
      .from("payments")
      .update({ status: "applied", applied_at: new Date().toISOString() })
      .eq("reference", reference);
    if (done.error) throw done.error;

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("paystack webhook failed", e);
    // 500 makes Paystack try again later.
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
