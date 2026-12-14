import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/admin';
import { AdminNav } from './admin-nav';
import './admin.css';

// Find leads now runs a web search step AND starts an agent job inside one server action. Without this, Vercel's default time limit can cut the action off
// before it answers, so the owner sees no message and the agent never starts.
export const maxDuration = 60;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}
