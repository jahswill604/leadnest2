// Shared by the lead feed and the Saved page: the lead shape and how age, freshness and source are shown.

export type Temp = "hot" | "warm" | "cold";

export type Lead = {
  id: string;
  source: string;
  source_url: string;
  post_text: string;
  poster: string | null;
  contact: string;
  niche: string | null;
  area: string | null;
  budget: string | null;
  urgency: string | null;
  posted_at: string;
  score: number;
  temperature: Temp;
};

export const LEAD_COLUMNS = "id, source, source_url, post_text, poster, contact, niche, area, budget, urgency, posted_at, score, temperature";

export const STATUSES = ["saved", "contacted", "won", "lost"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = { saved: "Saved", contacted: "Contacted", won: "Won", lost: "Lost" };

// "Real estate", "real-estate" and "Real_Estate" all become "realestate".
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export const ageDays = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

export function ago(iso: string) {
  const hours = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (hours < 1) return "Just now";
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = ageDays(iso);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

// Owner rule (2026-12-11): up to 7 days hot, 8 to 14 days warm, 15 to 28 days cold.
export function effective(l: { posted_at: string; temperature: Temp }): Temp {
  const d = ageDays(l.posted_at);
  if (d > 14) return "cold";
  if (d > 7) return "warm";
  return l.temperature === "hot" ? "hot" : "warm";
}

// A friendly name for where the post was found, e.g. "marketsquare.africa (from X)" becomes "Market Square Africa".
export function sourceLabel(source: string): string {
  const s = source.toLowerCase();
  if (s.includes("marketsquare")) return "Market Square Africa";
  if (/(^|[^a-z])x\.com|twitter/.test(s)) return "X";
  if (s.includes("facebook")) return "Facebook";
  if (s.includes("instagram")) return "Instagram";
  if (s.includes("tiktok")) return "TikTok";
  if (s.includes("reddit")) return "Reddit";
  if (s.includes("nairaland")) return "Nairaland";
  const host = s.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[\s/(]/)[0];
  return host || "Public post";
}

// Short age for the digest strip: "just now", "12 min ago", "3 h ago", "2 days ago".
export function agoShort(iso: string, now: number = Date.now()) {
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

// How many cards the feed shows at first, and how many more each "Show more" adds.
export const PAGE_SIZE = 4;

// Reads the `n` link value: how many cards to show. Anything odd falls back to one page.
export function shownCount(raw: unknown, total: number): number {
  const n = typeof raw === "string" && /^\d{1,4}$/.test(raw) ? parseInt(raw, 10) : PAGE_SIZE;
  return Math.min(Math.max(n, PAGE_SIZE), Math.max(total, 0));
}
