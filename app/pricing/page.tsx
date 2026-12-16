import { redirect } from "next/navigation";

// Payments are switched off for now. The old pricing page is gone from the site; anyone who opens /pricing goes to the home page.
// The plan code (lib/plans.ts, lib/plan-copy.ts) is still in the repo, untouched, so payments can be added back later.
export default function PricingPage() {
  redirect("/");
}
