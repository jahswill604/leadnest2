import { Suspense, type ReactNode } from 'react';
import { KeyStatus } from './key-status';
import { ResetPanel } from './reset-panel';
import './admin.css';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={<p className="container adm-muted">Checking Firecrawl keys...</p>}>
        <KeyStatus />
      </Suspense>
      <ResetPanel />
    </>
  );
}
