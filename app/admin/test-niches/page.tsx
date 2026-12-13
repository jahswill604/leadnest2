import { requireAdmin } from '@/lib/admin';
import { Tester } from './tester';
import { Everywhere } from './everywhere';

export const maxDuration = 60;

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <Everywhere />
      <Tester />
    </>
  );
}
