import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { AdminNav } from './admin-nav';
import './admin.css';

// Find leads now runs a web search step AND starts an agent job inside one server action. Without this, Vercel's default time limit can cut the action off
// before it answers, so the owner sees no message and the agent never starts.
export const maxDuration = 60;

// Feature 104: how many leads wait in Unclear, for the badge on the navigation. A failed read shows no badge.
// A layout is not drawn again when the owner moves between admin pages, so the number updates on a full reload.
async function unclearCount(): Promise<number> {
  try {
    const r = await createAdminSupabase().from('leads').select('id', { count: 'exact', head: true }).eq('intent_status', 'unclear');
    return r.count ?? 0;
  } catch {
    return 0;
  }
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const unclear = await unclearCount();
  return (
    <div className="adm-shell">
      <AdminNav unclear={unclear} />
      <div className="adm-body">{children}</div>
    </div>
  );
}
