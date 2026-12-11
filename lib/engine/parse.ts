import type { ParseResult } from "./types";
import { MAX_AGE_DAYS } from "./sitemap";

const JOB = /opportunit|recruit|\bhr\b|hiring|vacanc|jobs?\b/i;
const ADVERT =
  /^(we (offer|sell|provide|deliver|are)|i (offer|sell|provide)|available|for (sale|rent)|now (open|available)|our (services?|products?))|\b(hiring|vacancy|apply now|dm (me )?to order|we deliver)\b/i;
const PHONE = /(?:\+?234|0)[789][01]\d{8}/;

const field = (md: string, name: string) =>
  new RegExp(`${name}\\s*\\*\\*(.+?)\\*\\*`).exec(md)?.[1]?.trim() ?? null;

/** Turn one request page (markdown) into fields, or say why it is rejected. */
export function parseRequestPage(md: string, sourceUrl: string, now = new Date()): ParseResult {
  const header = /^(.+?) · (.+)$/m.exec(md);
  const title = /^# (.+)$/m.exec(md)?.[1]?.trim();
  const location = field(md, "LOCATION");
  const postedAt = field(md, "POSTED");
  if (!header || !title || !location || !postedAt) return { ok: false, reason: "missing_fields" };

  const category = header[1].trim();
  if (JOB.test(category)) return { ok: false, reason: "job_post" };
  if (!/port\s*harcourt/i.test(location) && !/port\s*harcourt/i.test(header[2]))
    return { ok: false, reason: "not_port_harcourt" };
  if (ADVERT.test(title)) return { ok: false, reason: "advert" };

  const t = Date.parse(postedAt);
  if (Number.isNaN(t) || t > now.getTime() + 3_600_000) return { ok: false, reason: "bad_date" };
  if (now.getTime() - t > MAX_AGE_DAYS * 86_400_000) return { ok: false, reason: "too_old" };

  const x = /\((https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/\d+)\)/.exec(md);
  const phone = PHONE.exec(title.replace(/[\s-]/g, ""))?.[0] ?? null;
  if (!x && !phone) return { ok: false, reason: "no_contact" };

  return {
    ok: true,
    req: {
      sourceUrl, category, title, location,
      postedAt: new Date(t).toISOString(),
      budget: field(md, "BUDGET"),
      originalUrl: x?.[1] ?? null,
      handle: x?.[2] ?? null,
      phone,
    },
  };
}
