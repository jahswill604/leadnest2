import { auth } from '@clerk/nextjs/server';
import { notFound } from 'next/navigation';

/**
 * True when this Clerk user id is in the Vercel variable ADMIN_USER_IDS
 * (Clerk user ids, comma separated). Fails closed when the variable is missing.
 * Feature 099: used by the plan rules so the owner account is always Pro.
 */
export function isAdminId(id: string | null | undefined): boolean {
  if (!id) return false;
  const admins = (process.env.ADMIN_USER_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return admins.includes(id);
}

/**
 * Owner-only gate. Anyone else gets a plain 404, so the page
 * does not even show that it exists.
 */
export async function requireAdmin(): Promise<string> {
  const { userId } = await auth();
  if (!userId || !isAdminId(userId)) notFound();
  return userId;
}
