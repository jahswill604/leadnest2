// Feature 059: batch AI review of leads already listed. One Groq call judges several posts: clear intent and city fit.
// Feature 068: same definition of a lead as ai-intent.ts (asking where to buy, who sells, for a vendor = a lead). A category that
// the keyword rules got wrong (a car rental filed under Real estate) no longer hides the lead: it is still a real request.
import { SYSTEM as LEAD_RULE } from './ai-intent';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';
const SYSTEM = `${LEAD_RULE.split(' Answer with JSON only')[0]}\nFor each numbered post decide two things.\n1 clear: true when the post is a lead as defined above.\n2 city_fits: true unless the post clearly points to a different city than the stored one. Always true when the stored city is Nationwide or missing.\nAnswer with JSON only: {"results":[{"i":1,"clear":true,"city_fits":true,"reason":"at most 8 words"}]} with one entry per post.`;

export type ReviewIn = { id: string; text: string; niche: string; city: string | null };
export type ReviewOut = { id: string; flag: string | null };
export type ReviewResult = { ok: true; items: ReviewOut[] } | { ok: false; status: number; retryAfter: number };

type Raw = { i?: unknown; clear?: unknown; city_fits?: unknown; reason?: unknown };

export async function reviewBatch(rows: ReviewIn[]): Promise<ReviewResult> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { ok: false, status: 0, retryAfter: 0 };
  const user = rows.map((r, n) => `#${n + 1} [city: ${r.city ?? 'unknown'}]\n<post>${r.text.slice(0, 700)}</post>`).join('\n\n');
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        reasoning_effort: 'low',
        max_completion_tokens: 1800,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) {
      console.error('ai review unavailable', res.status);
      return { ok: false, status: res.status, retryAfter: Number(res.headers.get('retry-after')) || 20 };
    }
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const json = body.choices?.[0]?.message?.content?.match(/\{[\s\S]*\}/)?.[0];
    const results = (json ? (JSON.parse(json) as { results?: Raw[] }).results : null) ?? [];
    const items: ReviewOut[] = [];
    for (const v of results) {
      const row = rows[Number(v.i) - 1];
      if (!row) continue;
      const why = String(v.reason ?? 'not sure').slice(0, 80);
      let flag: string | null = null;
      if (v.clear !== true) flag = `AI: ${why}`;
      else if (v.city_fits === false) flag = `AI: not clearly in ${row.city ?? 'this city'} (${why})`;
      items.push({ id: row.id, flag });
    }
    return { ok: true, items };
  } catch (e) {
    console.error('ai review failed', e instanceof Error ? e.message : e);
    return { ok: false, status: -1, retryAfter: 10 };
  }
}
