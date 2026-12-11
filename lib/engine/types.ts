export type Temp = "hot" | "warm" | "cold";

/** Fields read from one Market Square request page. */
export interface ParsedRequest {
  sourceUrl: string;
  category: string;
  title: string;
  location: string;
  postedAt: string; // ISO UTC
  budget: string | null;
  originalUrl: string | null;
  handle: string | null; // X handle without @
  phone: string | null; // only if written in the post text
}

export type ParseResult =
  | { ok: true; req: ParsedRequest }
  | { ok: false; reason: Reject };

export type Reject =
  | "missing_fields"
  | "not_port_harcourt"
  | "job_post"
  | "advert"
  | "too_old"
  | "bad_date"
  | "no_contact";

/** A row ready for public.leads (server inserts it with the service role). */
export interface LeadRow {
  source: string;
  source_url: string;
  post_text: string;
  poster: string | null;
  contact: string;
  niche: string;
  area: string;
  city: string;
  budget: string | null;
  urgency: string | null;
  posted_at: string;
  score: number;
  temperature: Temp;
  fingerprint: string;
}
