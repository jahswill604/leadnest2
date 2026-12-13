// Feature 082f, made open in 082g. The follow-up round of the all-niches job. Round 1 covers every niche; this brief is for the next rounds and names only
// the niches that gave few or no results, tells the agent to go wide again with new wording, and skips the links already found. Pure text, so it can be tested.

import { CONTEXT, NOT_LEAD, RETURN_ALL, SAFETY, freshness, forEach, goWide, alreadyFound, nicheList } from './agent-open';

export function buildFollowUpBrief(opts: { niches: { name: string; text: string }[]; now: Date; days: number; skip: string[]; credits: number }): string {
  const { now, days } = opts;
  return [
    `TASK: Find real people in Port Harcourt, Rivers State, Nigeria who are publicly asking to buy, rent or hire something in ANY of these niches. A first search found few or no requests for them, so look again, wider and harder, with new words and on different sites. They are potential customers, not people who sell or offer it.\n${nicheList(opts.niches)}`,
    CONTEXT,
    freshness(now, days),
    NOT_LEAD,
    goWide(`You have about ${opts.credits} credits: use them. Run at least 4 differently worded searches for each niche above, and do not spend more than a third of your effort on one niche.`),
    RETURN_ALL,
    forEach(true),
    SAFETY,
    alreadyFound(opts.skip),
  ].filter(Boolean).join('\n\n');
}
