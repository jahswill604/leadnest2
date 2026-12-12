# 058 AI intent check moved to Groq
Date: 2026-12-12. Commits: `8dee516` (Groq, llama-3.3-70b-versatile), `075da26` (model changed to openai/gpt-oss-120b).

What was made: the AI second opinion for NEW leads now calls Groq instead of Vercel AI Gateway. The Gateway returned 403 until a card was added (see 057), so the owner chose Groq.

Files changed: `lib/engine/ai-intent.ts` only. Endpoint `https://api.groq.com/openai/v1/chat/completions`, key from the Vercel variable `GROQ_API_KEY`, model `openai/gpt-oss-120b`, `reasoning_effort: low`, `max_completion_tokens: 400`, JSON answer, 10 second timeout, post text cut to 1,500 characters. The old `AI_GATEWAY_API_KEY` and OIDC token code was removed.

Decisions and why: the call still returns `null` when the key is missing or Groq fails, so the plain rules decide. The AI is a second opinion, never required. The model is a reasoning model, so thinking is kept short and room is left for the JSON.

Owner must do: make sure `GROQ_API_KEY` is set in Vercel, then run research and look for an `AI:` reason on a flagged post in `/admin/unclear`.

Not run: `tsc`, `next build`, a live call.

Next: 059.
