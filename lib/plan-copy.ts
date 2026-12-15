import { PRO_NICHE_LIMIT } from "./plans";

// Feature 110c: the words for the three plans, typed ONCE and used by the Pricing page, the onboarding plan step and Settings.
// Prices and days come from lib/plans.ts, so a price is never typed twice.
// BUSINESS_OPEN: Business can be paid for (feature 113, 110d). Set it to false to show "Opens soon" and hide the pay buttons.
export const BUSINESS_OPEN = true;

export const PLAN_POINTS = {
  free: (city: string) => [
    `Daily fresh leads for ${city}`,
    "1 niche of your choice, and your areas",
    "Lead dashboard with search and filters",
    "Save leads and track each one",
    "Call, WhatsApp and profile links on every lead",
  ],
  pro: [
    "Everything in Free",
    `Follow up to ${PRO_NICHE_LIMIT} niches`,
    "More cities and sources (coming soon)",
    "Email, WhatsApp and Telegram alerts (coming soon)",
    "Connect your own social pages (coming soon)",
  ],
  business: [
    "Everything in Pro",
    "Follow any number of niches",
    "Built for agencies and busy sellers who cover many niches",
  ],
} as const;
