// Feature 057: the one intent decision for every new lead. Obvious non-business by the rules = unclear (no AI cost). Otherwise the AI decides when reachable.
// Feature 067 (owner): a missing money word never holds a post, the AI decides. If the AI cannot be reached, a post with no money word or
// plain request in it is held as unclear (never saved unchecked); a post that has one stays clear as before.
// Feature 079a (owner, 2026-12-13): with `chooseCity` (X, other platforms, websites) a post that names MORE THAN ONE city is never rejected.
// The same AI call that decides the intent also picks the one city it is about. If the AI cannot be reached, or cannot tell, the post is held as
// unclear for the owner. A post that names one city keeps that city (decided by plain code, no extra AI cost).
// Feature 079b: Market Square requests follow the same rule. The city written on the page is offered to the AI as one of the choices.
import { ruleCheck, hasBusinessSign, type Verdict } from './business';
import { aiCheck } from './ai-intent';
import { namedCities } from './cities';
import type { LeadRow } from './lead';

export async function screenLead(lead: LeadRow | null, opts: { chooseCity?: boolean } = {}) {
  if (!lead) return null;
  const choose = opts.chooseCity ?? lead.source.startsWith('marketsquare');
  const named = choose ? namedCities(lead.post_text) : [];
  const many = named.length > 1;
  // A Market Square page states its own city, which may not be in the text: it stays one of the choices.
  const places = many && !named.includes(lead.city) ? [lead.city, ...named] : named;
  let v: Verdict = ruleCheck(lead.post_text, true);
  let city = lead.city;
  if (v.clear) {
    const ai = await aiCheck(lead.post_text, many ? places : undefined);
    if (ai) v = ai;
    else if (!hasBusinessSign(lead.post_text)) v = { clear: false, reason: 'AI could not check it and there is no clear sign they want to buy, hire or rent' };
    if (many && v.clear) {
      const aiCity = ai?.city?.toLowerCase();
      const pick = aiCity ? places.find((p) => p.toLowerCase() === aiCity) : undefined;
      if (pick) city = pick;
      else v = { clear: false, reason: ai ? 'AI could not tell which city it is about' : 'AI could not check it and the post names more than one city' };
    }
  }
  // When the city changed, the area is the city name (neighbourhoods are only known for Port Harcourt).
  const area = city === lead.city ? lead.area : city;
  return { ...lead, city, area, intent_status: v.clear ? 'clear' : 'unclear', intent_reason: v.clear ? null : v.reason };
}
