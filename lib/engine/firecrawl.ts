// Plain Firecrawl REST call. One page as markdown, main content only. Server only.
export async function scrapeMarkdown(url: string, maxAgeMs = 3_600_000): Promise<string> {
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key) throw new Error('FIRECRAWL_API_KEY is not set');
  const res = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, formats: ['markdown'], onlyMainContent: true, maxAge: maxAgeMs }),
  });
  if (!res.ok) throw new Error(`Firecrawl ${res.status} for ${url}`);
  const json = (await res.json()) as { data?: { markdown?: string } };
  return json.data?.markdown ?? '';
}
