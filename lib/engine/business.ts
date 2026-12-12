// Feature 057: is the poster clearly out to buy, hire or rent something? Plain rules, used before (and without) the AI check.
// Anything that is not clearly business goes to the owner's "Unclear intent" list. It is never shown to users until approved.
// Feature 066: a plain first-person request ("I need the full screen for Redmi Note 8", "looking for a phone") passes the rules.
// Feature 067 (owner): a missing money word never holds a post. With aiWillDecide the rules only stop obvious non-business (dating, jobs,
// money asks, chatter); everything else goes to the AI, which decides clear or unclear.
// Feature 069: an emoji like 😭 or "lol" no longer holds a post when the AI will decide; real requests use them all the time.
export type Verdict = { clear: true } | { clear: false; reason: string };

const DOUBTS: [RegExp, string][] = [
  [/\b(sex|oral|hook ?up|baddies|sugar (mummy|daddy)|girlfriend|boyfriend|cuddle|dildo|escort|go with me|a date|lady .{0,40}(enjoy|interested))\b/i, 'Dating or adult content'],
  [/\b(thugs?|beat (him|her|them|up|someone)|gun|kill)\b/i, 'Asks for violence'],
  [/\b(need|want|looking for|searching for|in need of)\b[^.?!]{0,25}\b(a job|jobs?\b(?! (this|on|at))|employment|internship|gigs?|placement|ppa|driving work)\b|\b(employ me|nysc placements?|car to drive for)\b/i, 'Job or work seeker'],
  [/\b(dear santa|help me with .{0,30}(fare|money)|clear (off )?(some |my )?debts?|send me money|assist me financially|giveaway)\b/i, 'Asking for money or help'],
  [/\b(volunteer|pro bono|for free|free of charge|accountability partner|study partner|to feature in|learn the trade|apprentice)\b/i, 'Not a paying request'],
  [/\b(play(ing)? (ball|football)|keeper|series .{0,30}to watch|movies? .{0,30}to watch|who else|anyone who knows .{0,30}knows)\b/i, 'Social chatter'],
];
const JOKE = /\b(fuck(ing)?|lmao|lol)\b|😂|🤣|😭/i;

// A sign that money can change hands: a thing, a place to rent, a seller or a paid service.
const BUSINESS = /\b(buy|bought|rent(al)?|hire|order|book(ing)?|pay(ing)?|price|cost|budget|how much|sells?|seller|selling|vendor|supplier|supply|plug|store|shop|market|agents?|realtors?|apartment|flat|self[- ]?con(tain(ed)?)?|room|house|land|duplex|shortlet|accommodation|deliver(y)?|repair(er)?|fix(ed)?|install(er)?|technician|mechanic|electrician|plumber|carpenter|painter|welder|tailor|designer|decorator|photographer|videographer|editor|barber|braider|stylist|makeup|lawyer|doctor|hospital|clinic|dentist|pharmacy|tutor|teacher|school|chef|baker|cake|driver|rider|dispatch|planner|recommend(ation)?s?|where (can|do|to|could) .{0,30}(get|find))\b/i;

// Feature 066: a first-person request for a thing or a service.
const ASKING = /\b(i (really |urgently )?(need|want)|i('| a)m (really |urgently )?(looking for|searching for|in need of)|(we|i) (are|am) (looking for|in need of)|(please |pls )?(does )?(anyone|any one|somebody|someone) (know|have|has|sells?|selling|can (get|supply|help|fix|recommend))|who (has|sells|can (supply|get|fix|help))|in need of|urgently (need|looking))\b/i;

/** True when the text holds a money word or a plain first-person request. */
export const hasBusinessSign = (raw: string): boolean => {
  const text = raw.replace(/\s+/g, ' ').trim();
  return BUSINESS.test(text) || ASKING.test(text);
};

/** aiWillDecide: the AI makes the final call, so a missing money word or a joking tone is not a reason to hold the post. */
export function ruleCheck(raw: string, aiWillDecide = false): Verdict {
  const text = raw.replace(/\s+/g, ' ').trim();
  for (const [re, reason] of DOUBTS) if (re.test(text)) return { clear: false, reason };
  if (!aiWillDecide) {
    if (JOKE.test(text)) return { clear: false, reason: 'Joke, rant or meme tone' };
    if (!hasBusinessSign(text)) return { clear: false, reason: 'No clear sign they want to buy, hire or rent' };
  }
  return { clear: true };
}
