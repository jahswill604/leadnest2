import { requireAdmin } from '@/lib/admin';
import { Tester } from './tester';
import { Everywhere } from './everywhere';
import { Deep } from './deep';

export const maxDuration = 60;

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <Deep />
      <Everywhere />
      <Tester />
    </>
  );
}
