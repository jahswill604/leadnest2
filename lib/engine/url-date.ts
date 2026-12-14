// Feature 084c. Many post addresses carry the post's real date inside their id. Reading it costs nothing and is exact,
// so an old post can never pass as new just because its snippet shows no date. No database, no network.
const IG_ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const big = (n: number) => BigInt(n);

/** The time the post was made, read from its address (TikTok, Instagram, Threads, X, LinkedIn). Null when the address does not say. */
export function postedFromUrl(url: string, now: Date = new Date()): Date | null {
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  const host = u.hostname.toLowerCase();
  const is = (d: string) => host === d || host.endsWith(`.${d}`);
  let ms: number | null = null;
  if (is('tiktok.com')) {
    const id = u.pathname.match(/\/(?:video|photo)\/(\d{18,20})/)?.[1];
    if (id) ms = Number(BigInt(id) >> big(32)) * 1000;
  } else if (is('x.com') || is('twitter.com')) {
    const id = u.pathname.match(/\/status\/(\d{16,20})/)?.[1];
    if (id) ms = Number(BigInt(id) >> big(22)) + 1288834974657;
  } else if (is('linkedin.com')) {
    const id = decodeURIComponent(u.pathname).match(/(?:activity|share|ugcPost)[-:](\d{18,20})/)?.[1];
    if (id) ms = Number(BigInt(id) >> big(22));
  } else if (is('instagram.com') || is('threads.net') || is('threads.com')) {
    const code = u.pathname.match(/\/(?:p|reel|reels|tv|post)\/([A-Za-z0-9_-]{10,12})(?:\/|$)/)?.[1];
    if (code) {
      let n = big(0);
      for (const c of code) n = n * big(64) + big(IG_ABC.indexOf(c));
      ms = Number(n >> big(23)) + 1314220021721;
    }
  }
  // Anything before 2012 or in the future is not a date.
  if (ms === null || ms < Date.UTC(2012, 0, 1) || ms > now.getTime() + 86_400_000) return null;
  return new Date(ms);
}
