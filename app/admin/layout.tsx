import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import Logo from '@/components/Logo';
import { AdminNav } from './admin-nav';
import './admin.css';

// Find leads now runs a web search step AND starts an agent job inside one server action. Without this, Vercel's default time limit can cut the action off
// before it answers, so the owner sees no message and the agent never starts.
export const maxDuration = 60;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();

  // Feature 104: the count on "Unclear intent" in the menu. It is only a badge, so if the read fails the badge is simply hidden.
  // The layout is not re-read on every tap, so the number updates on the next full page load.
  let unclear = 0;
  try {
    const { count } = await createAdminSupabase().from('leads').select('id', { count: 'exact', head: true }).eq('intent_status', 'unclear');
    unclear = count ?? 0;
  } catch {
    unclear = 0;
  }

  return (
    <div className="adm-shell">
      <AdminNav unclear={unclear} sideBrand={<Logo light />} topBrand={<Logo />} />
      <div className="adm-content">{children}</div>
    </div>
  );
}
