import type { IconName } from "@/components/Icon";
import { BUSINESS_PRICE_NAIRA, PRO_NICHE_LIMIT, PRO_PRICE_NAIRA, TRIAL_DAYS } from "./plans";
import { BUSINESS_OPEN } from "./plan-copy";

export const SITE = {
  name: "LeadNest",
  city: "Port Harcourt",
  // Support email shown on the Contact and Privacy pages (owner gave it on 15 December 2026).
  contactEmail: "certifiedcryptotrader@gmail.com",
};

export const NAV_LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/niches", label: "Niches" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export const STEPS = [
  {
    title: "Choose your niche and area",
    text: "Pick what you sell or offer and where you work. It takes about a minute.",
    detail: `You choose your niche (Free follows 1, Pro up to ${PRO_NICHE_LIMIT}, Business any number), optional neighborhoods, and how strong a lead must be before it is shown to you. You can change all of this later in settings.`,
  },
  {
    title: "We check public posts every day",
    text: "LeadNest reads public requests and keeps only fresh ones with a real contact.",
    detail:
      "Every 24 hours we scan public posts. A post is kept only if it is from the last 28 days, comes from a real person, and shows a phone number, WhatsApp or email written in the post itself.",
  },
  {
    title: "See your leads and reach out",
    text: "When a lead matches your niche it appears in your dashboard, with the contact from the post.",
    detail:
      "Each lead is scored from 0 to 100 on intent and freshness, and labelled hot, warm or cold. You see the original request, how fresh it is, and the contact. Save it, mark it contacted, and follow up.",
  },
];

export const NICHES: { name: string; text: string; icon: IconName }[] = [
  { name: "Real estate", text: "People looking to rent, buy or sell a home, land or shop.", icon: "home" },
  { name: "Cars", text: "Buyers and sellers of cars, plus people who need a driver or a mechanic.", icon: "car" },
  { name: "Phones and electronics", text: "Requests for phones, laptops, generators and repairs.", icon: "phone" },
  { name: "Fashion", text: "Tailors, outfits, shoes and bags that people ask for.", icon: "bag" },
  { name: "Home services", text: "Plumbers, cleaners, electricians and other repairs.", icon: "wrench" },
  { name: "Events", text: "Venues, caterers, photographers, decorators and MCs.", icon: "calendar" },
  { name: "Jobs and hiring", text: "People hiring staff or offering skills in Port Harcourt.", icon: "briefcase" },
  { name: "Business services", text: "Printing, logistics, design, accounting and similar needs.", icon: "building" },
  { name: "Food and catering", text: "Orders for meals, small chops, cakes and party food.", icon: "utensils" },
];

// How a lead is scored (0 to 100) on intent and freshness.
export const SCORE_PARTS = [
  { label: "Clear action: wants to buy, rent or hire", pts: 30 },
  { label: "Urgency: needs it soon", pts: 20 },
  { label: "Budget is stated", pts: 10 },
  { label: "Specific item, service or area", pts: 15 },
  { label: "Contact given, or asks for a DM or WhatsApp", pts: 5 },
  { label: "Freshness: newer posts score higher", pts: 20 },
];

export const TEMPS = [
  { name: "Hot", tone: "hot", range: "Up to 7 days old", text: "Fresh and clear. Reply today." },
  { name: "Warm", tone: "warm", range: "8 to 14 days old", text: "Still worth a message." },
  { name: "Cold", tone: "cold", range: "15 to 28 days old", text: "Shown if it is a quality lead. Removed after 28 days." },
];

// Neighborhoods people can target during onboarding (optional step).
export const AREAS = [
  "GRA", "Old GRA", "Rumuokoro", "Rumuola", "Trans Amadi", "Eliozu", "Woji",
  "Diobu", "Peter Odili Road", "Ada George", "Rukpokwu", "Choba", "Elelenwo", "D-Line",
];

// Feature 110c: the plan answers use the prices and limits from lib/plans.ts, so they can not drift from the real rules.
const BUSINESS_NOTE = BUSINESS_OPEN ? "" : " (opening soon)";

export const FAQS = [
  {
    q: "Where do the leads come from?",
    a: "From public posts. We start with Market Square Africa and public posts on X and Facebook, and will add more public sources over time.",
  },
  {
    q: "How fresh are the leads?",
    a: "Posts up to 7 days old are hot, 8 to 14 days old are warm, and 15 to 28 days old are cold. Good cold leads still show, marked cold. Everything is removed after 28 days. The list refreshes every 24 hours.",
  },
  {
    q: "Which cities do you cover?",
    a: "Port Harcourt for now. More cities will follow.",
  },
  {
    q: "Is it free?",
    a: `You can start free. Every new account can try Pro for ${TRIAL_DAYS} days with no card. After that, Free follows 1 niche, Pro (₦${PRO_PRICE_NAIRA.toLocaleString("en-NG")} for 30 days) follows up to ${PRO_NICHE_LIMIT}, and Business (₦${BUSINESS_PRICE_NAIRA.toLocaleString("en-NG")} for 30 days${BUSINESS_NOTE}) follows any number.`,
  },
  {
    q: "How many niches can I follow?",
    a: `Free accounts follow 1 niche. Pro follows up to ${PRO_NICHE_LIMIT}. Business follows any number.`,
  },
  {
    q: "What happens after the free trial?",
    a: `The trial lasts ${TRIAL_DAYS} days. After that you can pay for Pro to keep following up to ${PRO_NICHE_LIMIT} niches. If you do not pay, new leads stop until you do, and your saved leads stay open.`,
  },
  {
    q: "Do you contact people for me?",
    a: "No. We show you the lead and the contact from the post. You decide whether and how to reach out.",
  },
  {
    q: "Can LeadNest search private groups or pages?",
    a: "No. We read public posts only. Later you will be able to connect your own social pages so your own messages and comments can become leads.",
  },
  {
    q: "How is my data handled?",
    a: "We keep only what we need and show lead contacts to signed-in users only. Read the Privacy page for details.",
  },
];
