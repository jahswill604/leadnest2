// Feature 090. The web search returns many results as hidden Google links (google.com/goto?url=CAES...): the real post address is inside a token.
// Before this, every such result was thrown away unseen (on 2026-12-14, 390 of 455 results). Now the runner asks the link where it leads (the redirect
// answer's Location header) and uses the real address. A link that cannot be resolved stays as it was and is skipped as before.
import { realUrl } from './catchall-calc';

const HIDDEN = /^https?:\/\/([a-z0-9-]+\.)*google\.[a-z.]+\/goto\b/i;
const TIMEOUT_MS = 4_000;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/** True when the address is a hidden Google redirect whose real address could not be read from the link itself. */
export const isHidden = (url: string): boolean => HIDDEN.test(realUrl(url));

/** The real address from a redirect answer: only a 3xx answer with a web address that is not Google again. */
export function redirectTarget(status: number, location: string | null): string | null {
  if (status < 300 || status > 399 || !location || !/^https?:\/\//i.test(location)) return null;
  try {
    if (/(^|\.)google\.[a-z.]+$/i.test(new URL(location).hostname)) return null;
  } catch { return null; }
  return location;
}

async function follow(url: string): Promise<{ target: string | null; note: string }> {
  try {
    const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const target = redirectTarget(res.status, res.headers.get('location'));
    return { target, note: target ? 'ok' : `answered ${res.status}${res.headers.get('location') ? ' with a Google or unusable address' : ' with no redirect'}` };
  } catch (e) {
    return { target: null, note: `could not be followed (${e instanceof Error ? e.message.slice(0, 60) : 'error'})` };
  }
}

/** Resolves every hidden link in the hits at the same time. Never throws. `sample` explains the first failure, for the live log. */
export async function resolveHidden<T extends { url: string }>(hits: T[]): Promise<{ hits: T[]; hidden: number; resolved: number; sample: string | null }> {
  const todo = hits.filter((h) => isHidden(h.url));
  if (todo.length === 0) return { hits, hidden: 0, resolved: 0, sample: null };
  const got = new Map<string, string>();
  let sample: string | null = null;
  await Promise.all(todo.map(async (h) => {
    const r = await follow(h.url);
    if (r.target) got.set(h.url, r.target); else if (!sample) sample = r.note;
  }));
  return { hits: hits.map((h) => (got.has(h.url) ? { ...h, url: got.get(h.url) as string } : h)), hidden: todo.length, resolved: got.size, sample };
}
