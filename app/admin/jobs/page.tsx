import { requireAdmin } from '@/lib/admin';
import { JobPanel } from './panel';
import { Driver } from './Driver';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // one search step runs inside a server action of this page

export default async function JobsAdminPage() {
  await requireAdmin();
  return (
    <>
      <Driver />
      <JobPanel />
    </>
  );
}
