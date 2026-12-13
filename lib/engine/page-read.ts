// Features 081d, 081e, 082. Finds when a post was made: from its link, or by opening the page (1 credit).
import { post } from './firecrawl';
import { recordCredits } from './budget';
import { pageDate, type PageDate } from './page-date';

// TikTok video ids and Instagram post codes carry the time they were made.
export function dateFromUrl(url: string): number | null {
  const tt = url.match(/tiktok\.com\/.*\/video\/(\d{15,})/);
  if (tt) return Number(BigInt(tt[1]) / BigInt(4294967296)) * 1000;
  const ig = url.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|tv)\/([A-Za-z0-9_-]{10,})/);
  if (!ig) return null;
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let id = BigInt(0);
  for (const c of ig[1].slice(0, 11)) id = id * BigInt(64) + BigInt(abc.indexOf(c));
  return Number(id / BigInt(8388608)) + 1314220021721;
}

/** Opens the page (1 credit) and reads its date from the page details, then from the first lines of its text. */
export async function dateFromPage(url: string, now: number): Promise<PageDate> {
  try {
    const res = await post('/v2/scrape', { url, formats: ['markdown'], onlyMainContent: false });
    if (!res.ok) return null;
    await recordCredits('social', 1);
    const json = (await res.json()) as { data?: { markdown?: string; metadata?: Record<string, unknown> } };
    return pageDate(json.data?.metadata ?? {}, json.data?.markdown ?? '', now);
  } catch {
    return null;
  }
}
