// Small date helper for the admin pages. Always UTC so the owner and the server agree.
export function when(iso: string | null | undefined): string {
  if (!iso) return 'never';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'unknown' : `${d.toISOString().replace('T', ' ').slice(0, 16)} UTC`;
}
