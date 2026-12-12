import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/admin';
import { AdminNav } from './admin-nav';
import './admin.css';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}
