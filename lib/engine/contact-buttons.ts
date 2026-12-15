// Feature 092: which contact buttons a lead card shows.
// Owner rules (2026-12-14):
// - Number + "WhatsApp" in the post: WhatsApp button.
// - Number + "call" in the post, or neither word: Call button.
// - Post asks for both: both buttons.
// - No number: neither. Profile and post links show only when we have them.

export type ContactAction = {
  kind: 'whatsapp' | 'call' | 'profile' | 'post';
  label: string;
  href: string;
};

const WHATSAPP = /whats\s*-?app|\bwa\.me\b/i;
const CALL = /\bcall(s|ing)?\b/i;
const WEB = /^https?:\/\//i;

/** Nigerian numbers only: 080..., 234... and +234... become 234XXXXXXXXXX. Anything else is null. */
export function waNumber(raw: string): string | null {
  const d = raw.replace(/\D/g, '');
  if (/^0\d{10}$/.test(d)) return `234${d.slice(1)}`;
  return /^234\d{10}$/.test(d) ? d : null;
}

/** A Nigerian mobile number written in the post itself (0803 123 4567, +234 803 123 4567). Returns digits only, or null. */
export function phoneInText(text: string): string | null {
  const m = text.match(/(?<!\d)(?:\+?234|0)[\s.-]?[789][01](?:[\s.-]?\d){8}(?!\d)/);
  return m ? m[0].replace(/\D/g, '') : null;
}

/** `contact` can hold a phone number and a profile link, joined by " | ". First action is the main button. */
export function contactActions(contact: string, postText: string, postUrl: string): ContactAction[] {
  const parts = contact.split('|').map((p) => p.trim()).filter((p) => p && p.toLowerCase() !== 'not found');
  // The number in the contact field comes first; if there is none, a number written in the post counts.
  const phone = parts.find((p) => !WEB.test(p) && p.replace(/\D/g, '').length >= 7) ?? phoneInText(postText) ?? undefined;
  // Some leads store the post address in `contact`. That is not a profile, so it never becomes a Show profile button.
  const profile = parts.find((p) => WEB.test(p) && p !== postUrl);
  const out: ContactAction[] = [];

  if (phone) {
    const wa = WHATSAPP.test(postText) ? waNumber(phone) : null;
    if (wa) out.push({ kind: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/${wa}` });
    // "WhatsApp call" alone still means WhatsApp.
    const asksCall = CALL.test(postText.replace(/whats\s*-?app\s+calls?/gi, ''));
    if (!wa || asksCall) out.push({ kind: 'call', label: 'Call', href: `tel:${phone.replace(/[^\d+]/g, '')}` });
  }
  if (WEB.test(postUrl)) out.push({ kind: 'post', label: 'Show post', href: postUrl });
  if (profile) out.push({ kind: 'profile', label: 'Show profile', href: profile });
  return out;
}
