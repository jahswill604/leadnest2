"use server";

import { randomUUID } from "crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { initializeTransaction, paystackConfigured } from "@/lib/paystack";
import { PRO_PRICE_KOBO } from "@/lib/plans";

// Feature 105: "Pay for Pro". Starts a Paystack payment and sends the person to Paystack's own page.
// The user id comes from the Clerk session. Nothing here marks anyone as paid: only the webhook does that.
export async function startProPayment() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  if (!paystackConfigured()) redirect("/dashboard/settings?pay=unavailable#plan");

  let email = "";
  try {
    email = (await currentUser())?.primaryEmailAddress?.emailAddress ?? "";
  } catch {}
  if (!email) redirect("/dashboard/settings?pay=error#plan");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  if (!host) redirect("/dashboard/settings?pay=error#plan");

  let url: string | null = null;
  try {
    const res = await initializeTransaction({
      email,
      amountKobo: PRO_PRICE_KOBO,
      reference: `ln_${randomUUID().replace(/-/g, "")}`,
      callbackUrl: `${proto}://${host}/dashboard/settings?pay=done#plan`,
      metadata: { user_id: userId, plan: "pro" },
    });
    if (res.status && res.data?.authorization_url) url = res.data.authorization_url;
    else console.error("Paystack initialize refused", res.message);
  } catch (e) {
    console.error("startProPayment failed", e);
  }

  // redirect() works by throwing, so it must stay outside the try block.
  redirect(url ?? "/dashboard/settings?pay=error#plan");
}
