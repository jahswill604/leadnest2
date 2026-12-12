// Feature 057: is the poster clearly out to buy, hire or rent something? Plain rules, used before (and without) the AI check.
// Anything that is not clearly business goes to the owner's "Unclear intent" list. It is never shown to users until approved.
// Feature 066: a plain first-person request ("I need the full screen for Redmi Note 8", "looking for a phone") now passes the rules and goes
// to the AI check, which makes the final call. Before, such a post had no money word in it and was held as unclear without the AI ever seeing it.
export type Verdict = { clear: true } | { clear: false; reason: string };

const DOUBTS: [RegExp, string][] = [
  [/\b(sex|oral|hook ?up|baddies|sugar (mummy|daddy)|girlfriend|boyfriend|cuddle|dildo|escort|go with me|a date|lady .{0,40}(enjoy|interested))\b/i, 'Dating or adult content'],
  [/\b(thugs?|beat (him|her|them|up|someone)|gun|kill)\b/i, 'Asks for violence'],
  [/\b(need|want|looking for|searching for|in need of)\b[^.?!]{0,25}\b(a job|jobs?\b(?! (this|on|at))|employment|internship|gigs?|placement|ppa|driving work)\b|\b(employ me|nysc placements?|car to drive for)\b/i, 'Job or work seeker'],
  [/\b(dear santa|help me with .{0,30}(fare|money)|clear (off )?(some |my )?debts?|send me money|assist me financially|giveaway)\b/i, 'Asking for money or help'],
  [/\b(volunteer|pro bono|for free|free of charge|accountability partner|study partner|to feature in|learn the trade|apprentice)\b/i, 'Not a paying request'],
  [/\b(play(ing)? (ball|football)|keeper|series .{0,30}to watch|movies? .{0,30}to watch|who else|anyone who knows .{0,30}knows)\b/i, 'Social chatter'],
  [/\b(fuck(ing)?|lmao|lol)\b|😂|🤣|😭/i, 'Joke, rant or meme tone'],
];

// A sign that money can change hands: a thing, a place to rent, a seller or a paid service.
const BUSINESS = /\b(buy|bought|rent(al)?|hire|order|book(ing)?|pay(ing)?|price|cost|budget|how much|sells?|seller|selling|vendor|supplier|supply|plug|store|shop|market|agents?|realtors?|apartment|flat|self[- ]?con(tain(ed)?)?|room|house|land|duplex|shortlet|accommodation|deliver(y)?|repair(er)?|fix(ed)?|install(er)?|technician|mechanic|electrician|plumber|carpenter|painter|welder|tailor|designer|decorator|photographer|videographer|editor|barber|braider|stylist|makeup|lawyer|doctor|hospital|clinic|dentist|pharmacy|tutor|teacher|school|chef|baker|cake|driver|rider|dispatch|planner|recommend(ation)?s?|where (can|do|to|could) .{0,30}(get|find))\b/i;

// Feature 066: a first-person request for a thing or a service. The AI check decides whether the poster really wants to buy, hire or rent.
const ASKING = /\b(i (really |urgently )?(need|want)|i('| a)m (really |urgently )?(looking for|searching for|in need of)|(we|i) (are|am) (looking for|in need of)|(please |pls )?(does )?(anyone|any one|somebody|someone) (know|have|has|sells?|selling|can (get|supply|help|fix|recommend))|who (has|sells|can (supply|get|fix|help))|in need of|urgently (need|looking))\b/i;

export function ruleCheck(raw: string): Verdict {
  const text = raw.replace(/\s+/g, ' ').trim();
  for (const [re, reason] of DOUBTS) if (re.test(text)) return { clear: false, reason };
  if (!BUSINESS.test(text) && !ASKING.test(text)) return { clear: false, reason: 'No clear sign they want to buy, hire or rent' };
  return { clear: true };
}
