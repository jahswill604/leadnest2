// Feature 103b: the messages and the best-practice tips on the lead detail page. Pure functions: no database, no network.
// The messages are ready to send as they are. The sender's name and one line about what they do are OPTIONAL: when given they are added,
// when not the sentence is simply left out, so there are never [brackets] to fill in. Nothing here states a price, a result or an
// experience the sender did not write. The public comment never carries the budget.
import type { IntentKind } from "./lead-intent";

const NEED: Record<IntentKind, string> = {
  rent: "finding a place to rent",
  buy: "what you want to buy",
  repair: "getting this fixed",
  hire: "the help you need",
  recommend: "what you are asking for",
  general: "what you need",
};

const ASK: Record<IntentKind, string> = {
  rent: "Are you still looking? Tell me the type of place you want and I will send what fits.",
  buy: "Are you still looking? Tell me exactly what you need and I will send options.",
  repair: "What is the problem, and where are you? I will tell you how soon I can come.",
  hire: "Tell me what you need done and by when, and I will send you a quote.",
  recommend: "Can I send you details of what I offer?",
  general: "Can I send you details of what I offer?",
};

export type ReplyInput = {
  kind: IntentKind;
  /** true for Market Square (a request on a listing site), false for a public post with a comment box */
  listing: boolean;
  place?: string | null;
  budget?: string | null;
  name?: string;
  offer?: string;
};

export type Reply = { id: "comment" | "comment-closed" | "dm" | "message"; title: string; hint: string; text: string };

const sentence = (s?: string) => {
  const t = (s ?? "").trim().replace(/[.!\s]+$/, "");
  return t ? `${t}.` : "";
};

export function replies(i: ReplyInput): Reply[] {
  const name = i.name?.trim() ?? "";
  const who = name ? ` This is ${name}.` : "";
  const offer = sentence(i.offer);
  const offerPart = offer ? ` ${offer}` : "";
  const place = i.place?.trim();
  const b = i.budget?.trim() ?? "";
  const budget = b && b.toLowerCase() !== "not found" ? b : "";
  const hello = name ? `Hello, this is ${name}.` : "Hello,";
  const dm = `${hello} I saw your ${i.listing ? "request" : "post"}${place ? ` in ${place}` : ""}.${offerPart}${budget ? ` You mentioned a budget of ${budget}.` : ""} ${ASK[i.kind]}`;

  if (i.listing) {
    return [{ id: "message", title: "Message to send", hint: "For a text, WhatsApp or the site's message box.", text: dm }];
  }
  return [
    {
      id: "comment",
      title: "Reply as a comment",
      hint: "Post this under their post, then send the message below.",
      text: `Hi, I can help with ${NEED[i.kind]}.${who}${offerPart} I'm sending you a message now.`,
    },
    {
      id: "comment-closed",
      title: "Comment if their messages are closed",
      hint: "Use this instead when you cannot message them.",
      text: `Hi, I can help with ${NEED[i.kind]}.${who}${offerPart} Your messages look closed, so please message me or send your WhatsApp number.`,
    },
    { id: "dm", title: "Message if their messages are open", hint: "Send it right after your comment.", text: dm },
  ];
}

export type PracticeInput = { listing: boolean; urgent: boolean; old: boolean; hasPhone: boolean };

/** Short rules for THIS lead: what it is (public post or listing), how old it is, whether it is urgent, whether there is a number. */
export function practice(i: PracticeInput): string[] {
  const out: string[] = [];
  if (i.urgent) out.push("This one looks urgent. Reply to it before anything else.");
  out.push(
    i.old
      ? "This post is a week old or more. They may already have found help, so open by asking if they still need it."
      : "Reply while the post is fresh. People often choose from the first few replies.",
  );
  if (i.listing) {
    out.push(
      i.hasPhone
        ? "Their number is in the post. Call, or send the message on WhatsApp, and say who you are in the first line."
        : "Send the message above and say who you are in the first line.",
    );
  } else {
    out.push(
      "Comment first and keep it short. Never put a phone number or a price in a public comment.",
      "Then send the private message. If their messages are closed, use the second comment.",
      "Change a few words for each person. The same text sent to many people gets accounts flagged as spam.",
    );
  }
  out.push(
    "Only promise what you can deliver. Ask what they need and by when.",
    "No answer after a day or two? Send one polite follow-up, then stop.",
    "Not a fit for your business? Hide it with the three dots at the top so your feed stays clean.",
  );
  return out;
}
