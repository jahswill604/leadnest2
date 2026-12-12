import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { when } from '../fmt';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Users', robots: { index: false, follow: false } };

type Profile = { user_id: string; email: string | null; niches: string[]; neighborhoods: string[]; onboarding_completed: boolean; created_at: string };

export default async function UsersPage() {
  await requireAdmin();
  const db = createAdminSupabase();
  const [{ data, error }, all, done] = await Promise.all([
    db.from('profiles').select('user_id, email, niches, neighborhoods, onboarding_completed, created_at').order('created_at', { ascending: false }).limit(100),
    db.from('profiles').select('user_id', { count: 'exact', head: true }),
    db.from('profiles').select('user_id', { count: 'exact', head: true }).eq('onboarding_completed', true),
  ]);
  const users = (data ?? []) as Profile[];
  const ids = users.map((u) => u.user_id);
  const { data: prefs } = ids.length
    ? await db.from('alert_preferences').select('user_id, channel').eq('enabled', true).in('user_id', ids)
    : { data: [] as { user_id: string; channel: string }[] };
  const channels = new Map<string, string[]>();
  for (const p of (prefs ?? []) as { user_id: string; channel: string }[]) channels.set(p.user_id, [...(channels.get(p.user_id) ?? []), p.channel]);

  return (
    <main className="container adm">
      <h1>Users</h1>
      <div className="adm-stats">
        <span><b>{all.count ?? 0}</b>Accounts</span>
        <span><b>{done.count ?? 0}</b>Finished setup</span>
        <span><b>{(all.count ?? 0) - (done.count ?? 0)}</b>Not finished</span>
      </div>
      <p className="adm-muted">The newest {users.length} accounts. This list is read only. To remove an account, use the Clerk dashboard.</p>

      {error && <div className="adm-card"><p className="adm-error">Could not load users.</p><p className="adm-muted">{error.message}</p></div>}
      {!error && users.length === 0 && <div className="adm-card"><p>No accounts yet.</p></div>}

      {users.map((u) => (
        <div className="adm-card" key={u.user_id}>
          <p><strong>{u.email ?? 'No email saved'}</strong></p>
          <p className={u.onboarding_completed ? 'adm-good' : 'adm-muted'}>{u.onboarding_completed ? 'Setup finished' : 'Setup not finished'}</p>
          <p className="adm-muted">Categories: {u.niches.length ? u.niches.join(', ') : 'none chosen'}</p>
          <p className="adm-muted">Areas: {u.neighborhoods.length ? u.neighborhoods.join(', ') : 'whole city'}</p>
          <p className="adm-muted">Alerts: {channels.get(u.user_id)?.join(', ') ?? 'none on'} / Joined {when(u.created_at)}</p>
        </div>
      ))}
    </main>
  );
}
