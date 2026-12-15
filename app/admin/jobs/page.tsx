import { requireAdmin } from '@/lib/admin';
import { JobPanel } from './panel';

export const dynamic = 'force-dynamic';

export default async function JobsAdminPage() {
  await requireAdmin();
  return <JobPanel />;
}
