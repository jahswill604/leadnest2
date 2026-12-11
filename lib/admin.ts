import { auth } from '@clerk/nextjs/server';
import { notFound } from 'next/navigation';

/**
 * Owner-only gate. Admin ids come from the Vercel variable ADMIN_USER_IDS
 * (Clerk user ids, comma separated). Anyone else gets a plain 404, so the page
 * does not even show that it exists. Fails closed when the variable is missing.
 */
export async function requireAdmin(): Promise<string> {
  const { userId } = await auth();
  const admins = (process.env.ADMIN_USER_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!userId || !admins.includes(userId)) notFound();
  return userId;
}
