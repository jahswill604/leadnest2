// Feature 057: the one intent decision for every new lead. Doubtful by the rules = unclear (no AI cost). Otherwise the AI decides when reachable.
import { ruleCheck } from './business';
import { aiCheck } from './ai-intent';
import type { LeadRow } from './lead';

export async function screenLead(lead: LeadRow | null) {
  if (!lead) return null;
  let v = ruleCheck(lead.post_text);
  if (v.clear) v = (await aiCheck(lead.post_text)) ?? v;
  return { ...lead, intent_status: v.clear ? 'clear' : 'unclear', intent_reason: v.clear ? null : v.reason };
}
