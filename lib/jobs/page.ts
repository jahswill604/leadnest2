// Feature 133b. Opens ONE job page for the job search. Server only.
// The lead engine's scrapeMarkdown asks Firecrawl for the main content only, which often cuts out the header or side panel where job sites
// show "Posted 3 days ago". Job pages are read whole, so the posting date is still there. The lead engine's function is not touched.
import { post } from '@/lib/engine/firecrawl';

export async function scrapeJobPage(url: string): Promise<string> {
  const res = await post('/v2/scrape', { url, formats: ['markdown'], onlyMainContent: false, maxAge: 3_600_000 });
  if (!res.ok) throw new Error(`Firecrawl ${res.status} for ${url}: ${(await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200) || 'no body'}`);
  const json = (await res.json()) as { data?: { markdown?: string; metadata?: { statusCode?: number } } };
  const code = json.data?.metadata?.statusCode;
  if (code === 404 || code === 410) throw new Error(`Page answered ${code}: ${url}`);
  try {
    await (await import('@/lib/engine/budget')).recordCredits('websites', 1);
  } catch (e) {
    console.error('credit count failed', e);
  }
  return (json.data?.markdown ?? '').slice(0, 60_000);
}
