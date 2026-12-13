import { requireAdmin } from '@/lib/admin';
import { Tester } from './tester';

export const maxDuration = 60;

export default async function Page() {
  await requireAdmin();
  return <Tester />;
}
