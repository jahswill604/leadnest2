// Feature 103: what a lead is asking for, read from the words of the post, and message drafts the person can copy.
// Plain rules, no AI call, so the same post always gives the same answer and nothing is invented. The first matching rule wins.
// The drafts never state a fact about the sender: the sender writes their own name and one line about what they do. Until they
// do, the gaps stay visible as [brackets] so a half-written message is easy to spot.

export type IntentKind = "rent" | "buy" | "repair" | "hire" | "recommend" | "general";

const RULES: [IntentKind, RegExp][] = [
  ["rent", /\b(rent|renting|rental|lease|leasing|to let|tenant)\b/i],
  ["buy", /\b(buy|buying|purchase|purchasing)\b/i],
  ["repair", /\b(fix|fixing|repair|repairs|repairing|servicing|install|installing|installation)\b/i],
  ["hire", /\b(hire|hiring|hired|need someone|need a person|looking for someone)\b/i],
  [
    "recommend",
    /\b(recommend|recommendation|recommendations|suggest|referral|referrals|who can|who does|who knows|anyone who|anyone that|anyone know|anyone knows)\b/i,
  ],
];

const HEADLINE: Record<IntentKind, string> = {
  rent: "Looking to rent",
  buy: "Looking to buy",
  repair: "Needs something fixed or installed",
  hire: "Looking to hire someone",
  recommend: "Asking for a recommendation",
  general: "Asking for help or a quote",
};

export function leadIntent(postText: string): { kind: IntentKind; headline: string } {
  const hit = RULES.find(([, re]) => re.test(postText));
  const kind: IntentKind = hit ? hit[0] : "general";
  return { kind, headline: HEADLINE[kind] };
}

const NEED: Record<IntentKind, string> = {
  rent: "a place to rent",
  buy: "what you are looking to buy",
  repair: "getting this fixed",
  hire: "the help you need",
  recommend: "what you are asking for",
  general: "what you need",
};

const QUESTION: Record<IntentKind, string> = {
  rent: "Are you still looking? Tell me the type of place you want and I will send what fits.",
  buy: "Are you still looking? Tell me exactly what you need and I will send options.",
  repair: "What is the problem, and where are you? I will tell you how soon I can come.",
  hire: "Tell me what you need done and by when, and I will send you a quote.",
  recommend: "Can I send you details of what I offer?",
  general: "Can I send you details of what I offer?",
};

export const NAME_HOLE = "[your name]";
export const OFFER_HOLE = "[what you do, in one sentence]";

export type DraftInput = {
  kind: IntentKind;
  name?: string;
  offer?: string;
  place?: string | null;
  budget?: string | null;
};

/** `comment` is the short public reply. `dm` is the private message (direct message or WhatsApp). */
export function drafts(i: DraftInput): { comment: string; dm: string } {
  const name = i.name?.trim() || NAME_HOLE;
  const offer = (i.offer?.trim() || OFFER_HOLE).replace(/[.!\s]+$/, "") + ".";
  const place = i.place?.trim();
  const budget = i.budget && i.budget.trim() && i.budget.trim().toLowerCase() !== "not found" ? i.budget.trim() : "";

  const comment = `Hi, I can help with ${NEED[i.kind]}. I'm ${name}. ${offer} I will send you a message now.`;
  const dm = [
    `Hello, I saw your post${place ? ` in ${place}` : ""}.`,
    `I'm ${name}. ${offer}`,
    budget ? `You mentioned a budget of ${budget}.` : "",
    QUESTION[i.kind],
  ]
    .filter(Boolean)
    .join(" ");
  return { comment, dm };
}

/** True while a [bracket] gap is still in the text. */
export const hasHoles = (text: string) => /\[[^\]]+\]/.test(text);
