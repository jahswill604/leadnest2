export const SITE = {
  name: "LeadNest",
  city: "Port Harcourt",
  // Add your real support email here. The Contact page shows it when it is set.
  contactEmail: "",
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
    detail:
      "You choose one or more niches, optional neighborhoods, and how hot a lead must be before you hear about it. You can change all of this later in settings.",
  },
  {
    title: "We check public posts every day",
    text: "LeadNest reads public requests and keeps only fresh ones with a real contact.",
    detail:
      "Every 24 hours we scan public posts. A post is kept only if it is from the last 14 days, comes from a real person, and shows a phone number, WhatsApp or email written in the post itself.",
  },
  {
    title: "Get alerted and reach out",
    text: "When a lead matches your niche you are notified, with the contact from the post.",
    detail:
      "Each lead is scored from 0 to 100 and labelled hot, warm or cold. You see the original request, how fresh it is, and the contact. Save it, mark it contacted, and follow up.",
  },
];

export const NICHES = [
  { name: "Real estate", text: "People looking to rent, buy or sell a home, land or shop." },
  { name: "Cars", text: "Buyers and sellers of cars, plus people who need a driver or a mechanic." },
  { name: "Phones and electronics", text: "Requests for phones, laptops, generators and repairs." },
  { name: "Fashion", text: "Tailors, outfits, shoes and bags that people ask for." },
  { name: "Home services", text: "Plumbers, cleaners, electricians and other repairs." },
  { name: "Events", text: "Venues, caterers, photographers, decorators and MCs." },
  { name: "Jobs and hiring", text: "People hiring staff or offering skills in Port Harcourt." },
  { name: "Business services", text: "Printing, logistics, design, accounting and similar needs." },
  { name: "Food and catering", text: "Orders for meals, small chops, cakes and party food." },
];

export const FAQS = [
  {
    q: "Where do the leads come from?",
    a: "From public posts. We start with Market Square Africa and will add more public sources over time.",
  },
  {
    q: "How fresh are the leads?",
    a: "Only leads posted in the last 14 days are shown. The list refreshes every 24 hours.",
  },
  {
    q: "Which cities do you cover?",
    a: "Port Harcourt for now. More cities will follow.",
  },
  {
    q: "Is it free?",
    a: "Yes, while we are in beta. Paid plans will come later and we will tell you before anything changes.",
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
