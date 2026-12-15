"use server";

import { randomUUID } from "crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { initializeTransaction, paystackConfigured } from "@/lib/paystack";
import { priceKobo, type PaidPlan } from "@/lib/billing";

// Feature 105: "Pay for Pro". Starts a Paystack payment and sends the person to Paystack's own page.
// The user id comes from the Clerk session. Nothing here marks anyone as paid: only the webhook does that.
// Feature 109c: the same payment can start from the plan step of onboarding. Only the page Paystack sends the person back to
// (and the page shown if something fails) is different. Both buttons are form actions, so these functions take no arguments.

type Where = { back: string; unavailable: string; error: string };

const FROM_SETTINGS: Where = {
  back: "/dashboard/settings?pay=done#plan",
  unavailable: "/dashboard/settings?pay=unavailable#plan",
  error: "/dashboard/settings?pay=error#plan",
};

const FROM_ONBOARDING: Where = {
  back: "/onboarding?pay=done",
  unavailable: "/onboarding?pay=unavailable",
  error: "/onboarding?pay=error",
};

async function begin(where: Where, plan: PaidPlan): Promise<never> {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  if (!paystackConfigured()) redirect(where.unavailable);

  let email = "";
  try {
    email = (await currentUser())?.primaryEmailAddress?.emailAddress ?? "";
  } catch {}
  if (!email) redirect(where.error);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  if (!host) redirect(where.error);

  let url: string | null = null;
  try {
    const res = await initializeTransaction({
      email,
      amountKobo: priceKobo(plan),
      reference: `ln_${randomUUID().replace(/-/g, "")}`,
      callbackUrl: `${proto}://${host}${where.back}`,
      metadata: { user_id: userId, plan },
    });
    if (res.status && res.data?.authorization_url) url = res.data.authorization_url;
    else console.error("Paystack initialize refused", res.message);
  } catch (e) {
    console.error("start payment failed", e);
  }

  // redirect() works by throwing, so it must stay outside the try block.
  redirect(url ?? where.error);
}

export async function startProPayment() {
  await begin(FROM_SETTINGS, "pro");
}

// Feature 109c: "Pay for Pro" on the plan step of onboarding. Paystack sends the person back to /onboarding?pay=done.
export async function startOnboardingProPayment() {
  await begin(FROM_ONBOARDING, "pro");
}

// Feature 113 (110d): the same two buttons for Business.
export async function startBusinessPayment() {
  await begin(FROM_SETTINGS, "business");
}

export async function startOnboardingBusinessPayment() {
  await begin(FROM_ONBOARDING, "business");
}
