// Feature 057: the one intent decision for every new lead. Obvious non-business by the rules = unclear (no AI cost). Otherwise the AI decides when reachable.
// Feature 067 (owner): a missing money word never holds a post, the AI decides. If the AI cannot be reached, a post with no money word or
// plain request in it is held as unclear (never saved unchecked); a post that has one stays clear as before.
import { ruleCheck, hasBusinessSign } from './business';
import { aiCheck } from './ai-intent';
import type { LeadRow } from './lead';

export async function screenLead(lead: LeadRow | null) {
  if (!lead) return null;
  let v = ruleCheck(lead.post_text, true);
  if (v.clear) {
    const ai = await aiCheck(lead.post_text);
    if (ai) v = ai;
    else if (!hasBusinessSign(lead.post_text)) v = { clear: false, reason: 'AI could not check it and there is no clear sign they want to buy, hire or rent' };
  }
  return { ...lead, intent_status: v.clear ? 'clear' : 'unclear', intent_reason: v.clear ? null : v.reason };
}
