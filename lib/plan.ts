// Plans. Free accounts follow ONE niche. Admin accounts (ADMIN_USER_IDS in Vercel, Clerk user ids, comma separated) follow any number.
// There is no paid plan yet (price and billing provider are still to be chosen), so every non-admin account is Free.
// When Pro exists, this is the one place to change: return the Pro limit for Pro users.
// The limit is checked on the SERVER (saveOnboarding, the dashboard feed, Settings), never only in the browser.
export const FREE_NICHE_LIMIT = 1;

export function isAdminId(userId: string | null | undefined): boolean {
  if (!userId) return false;
  const admins = (process.env.ADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return admins.includes(userId);
}

// Number of niches this person may follow. Infinity for admin.
export function nicheLimitFor(userId: string | null | undefined): number {
  return isAdminId(userId) ? Infinity : FREE_NICHE_LIMIT;
}
