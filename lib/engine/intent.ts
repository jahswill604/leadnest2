// Feature 047: clear-intent gate. A lead must be a real person asking to buy, hire, rent or find something.
// Plain code, no AI (rule 21). Adverts, replies, opinions, essays and memes are rejected with a reason.
// Feature 049: fixed the trailing \b bug that made "Price:" and "Size:" never match, and added announcements,
// testimonials, marketing questions and WhatsApp-link adverts (the Stevia, SATL and "trustworthy plug" posts).
// Feature 068: more first-person asks ("can anyone recommend ...", "in search of ...", "looking to buy ...", "where to get ..."), see ASKS.
export type Intent = { ok: true } | { ok: false; reason: string };

const MAX_WORDS = 100;

// Seller or business voice: someone offering, not asking.
const SELLER = /\b(place (an? )?orders?|order now|dm (me |us )?(to|for) (order|book)|call\s*\/?\s*whatsapp|call or whatsapp|whatsapp (us|me)|book (now|today|your)|we (can|will|do) (supply|source|deliver|make|fix|install|offer|provide|get you|help you|bake|sell|handle|repair|tell you)|we (offer|provide|supply|sell|deliver|bake|are (a|an|into))|i (can|will) (make|supply|deliver|bake|sell|get you)|i (bake|create|sell|supply)\b|our (services?|team|shop|store|products?)|(show|support) my (small )?business|link in bio|click the link|follow us|delighted to|now (available|open|selling)|available (now|for|at|in))\b/i;
// Field labels of an advert. Kept apart from SELLER because a trailing \b after ":" never matches.
const SELLER_FIELDS = /\b(price|size|flavou?r|delivery fee)\s*:/i;
// WhatsApp order links and "Dm/Whatsapp" call-to-action lines.
const SELLER_LINKS = /wa\.me\/|api\.whatsapp\.com|whatsapp\.com\/send|\bdm\s*\/\s*whats?app\b/i;
// A seller talking to the crowd ("Are you looking for a sugar substitute?").
const MARKETING = /\bare you (looking|searching|in need|tired|struggling|planning|in the market)\b|\bis (a|an) [^.?!]{0,60}\b(made for|designed for|perfect for|ideal for)\b|\bgrab yours\b/i;
// A business announcing itself.
const ANNOUNCE = /\b(proud|excited|happy|pleased|thrilled|delighted) to (announce|share|inform|introduce|unveil)\b|\bwe (started|began|launched|opened)\b|\bgrand opening\b|\bis finally in\b/i;
// Praise for a seller or a thank-you post, not a request.
const TESTIMONIAL = /\bi must (sincerely )?commend\b|\bexcellent customer (experience|service)\b|\bhighly recommended?\b|\bi (ordered|bought|got) [^.?!]{0,40}\bfrom (him|her|them)\b|\bpatronize\b|\btrustworthy (plug|vendor|seller)\b|\bshout ?out to\b/i;
// Talking about people in general, not asking for oneself.
const GENERAL = /\b(most people|many people|people (are|who)|hard to give|exact count|recent searches|according to)\b/i;
// A reply or advice written to someone else.
const ADVICE = /\b(you do not end up|you don't end up|i would advise|i recommend (that )?you|stick to|your [A-Za-z]+ service|you should|you can (also )?(try|check|get|find|use|buy))\b/i;
// A wish, opinion or "when I travel" story, not an active request.
const HYPOTHETICAL = /\b(when i'?m (on|in|at|going|back|visiting)|should be no different|i may (stay|go)|imagine (if|a|an)|wish (somebody|someone|there))\b/i;
// "Where can I get this jacket": the item is in a picture the engine cannot see.
const PICTURE = /\bwhere can (i|we) (get|buy|find|see) (this|these|that|it)\b|\b(need|want) this (jacket|dress|shoes?|bag|outfit|design|one|thing|item|wristwatch|watch)\b/i;
// Asking for a film, song or show to be made.
const ENTERTAINMENT = /\b(somebody|someone|anybody)\b[^.?!]{0,30}\b(make|produce|write|direct|shoot)\b[^.?!]{0,60}\b(movie|film|series|song|show|documentary)\b/i;
const MEME = /\b(who else|am i the only one|unpopular opinion|hot take|tag (a|someone|your)|rt if|retweet if|quote this)\b/i;

// A real ask, in the person's own voice.
const ASKS: RegExp[] = [
  /\b(i|we|i'm|im|i am|we're|we are|me|my (friend|boss|wife|husband|sister|brother|family|company|church|office)|our (company|office|church|team))\b[^.?!]{0,40}\b(need|needs|looking for|look for|searching for|in need of|require|requires|want(ed)? to (buy|hire|rent|get|find|book)|looking to (buy|hire|rent|get|find|book)|trying to (buy|hire|rent|find|get))\b/i,
  /\b(anyone|anybody|someone|somebody|who)\b[^.?!]{0,40}\b(sells?|selling|knows?|offers?|repairs?|fix(es)?|supplies|supply|deliver(s)?|rents?|renting|has|have|can (help|recommend|supply|fix|make|do|get|link|refer|suggest))\b/i,
  /\bwhere (can|do|could|to|would) (i|we|one|you)\b[^.?!]{0,40}\b(buy|get|find|rent|hire|book|fix|repair|order)\b/i,
  /\b(please|pls|kindly)\b[^.?!]{0,20}\b(recommend|suggest|refer|link me|help me find|help me with|connect me)\b|\b(recommendations?|referrals?|suggestions?) (for|on|please|pls)\b|\b(recommend|suggest) (me )?(a|an|any|some|good)\b/i,
  /\bhow much (is|does|for|do)\b|\bwhat('| i)?s the (price|cost|rate) (of|for)\b/i,
  /^\W*(urgent(ly)?\W+)?(need|needed|looking for|wanted|searching for|in need of)\b/i,
  // Feature 068: "Can anyone recommend a good electrician", "Does anybody sell ...", "Is there anyone who repairs ..."
  /\b(can|does|do|is there)\s+(any ?one|anybody|someone|somebody)\b[^.?!]{0,50}\b(sell|supply|offer|recommend|suggest|fix|repair|make|know|have|get|link|rent|deliver|help)/i,
  // Feature 068: "In search of a ...", "Looking to buy a ..." without "I".
  /^\W*(urgent(ly)?\W+)?(in search of|looking to (buy|hire|rent|get|find|book))\b/i,
  /^\W*(urgent(ly)?\W+)?where to (buy|get|find|rent|hire|book)\b/i,
  // Feature 068: a short vendor question that starts the post, "Any good plumber in Port Harcourt?"
  /^\W*any (good |reliable |trusted |affordable )?(vendors?|plugs?|suppliers?|dealers?|mechanics?|plumbers?|electricians?|caterers?|photographers?|designers?|tailors?|barbers?|technicians?|lawyers?|agents?)\b[^.!]{0,50}\?/i,
];

const words = (t: string) => t.split(/\s+/).filter(Boolean).length;

export function judgeIntent(raw: string): Intent {
  const text = raw.replace(/\s+/g, ' ').trim();
  const no = (reason: string): Intent => ({ ok: false, reason });
  if (words(text) > MAX_WORDS) return no('too long: reads like an essay or an advert');
  if ((text.match(/ \.\.\. /g) ?? []).length >= 2) return no('joined excerpts, not one full post');
  if (SELLER.test(text) || SELLER_FIELDS.test(text) || SELLER_LINKS.test(text)) return no('seller or business advert');
  if (MARKETING.test(text)) return no('seller marketing to the crowd');
  if (ANNOUNCE.test(text)) return no('business announcement');
  if (TESTIMONIAL.test(text)) return no('praise or thank-you, not a request');
  if (GENERAL.test(text)) return no('general comment, not a request');
  if (ADVICE.test(text)) return no('a reply or advice, not a request');
  if (HYPOTHETICAL.test(text)) return no('opinion or story, not a request');
  if (PICTURE.test(text)) return no('points at a picture, item not described');
  if (ENTERTAINMENT.test(text)) return no('asks for a film, song or show to be made');
  if (MEME.test(text)) return no('meme or chatter');
  if (!ASKS.some((r) => r.test(text))) return no('no clear first-person request');
  return { ok: true };
}
