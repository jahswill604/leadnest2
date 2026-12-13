'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/admin', label: 'Engine' },
  { href: '/admin/test-niches', label: 'Test niches' },
  { href: '/admin/unclear', label: 'Unclear intent' },
  { href: '/admin/keys', label: 'API keys' },
  { href: '/admin/leads', label: 'Leads' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/activity', label: 'Activity' },
  { href: '/admin/settings', label: 'Settings' },
];

export function AdminNav() {
  const path = usePathname() ?? '';
  return (
    <header className="adm-top">
      <div className="container adm-top-in">
        <strong className="adm-brand">LeadNest admin</strong>
        <Link href="/dashboard" className="adm-back">Back to app</Link>
      </div>
      <nav className="container adm-nav" aria-label="Admin sections">
        {ITEMS.map((i) => {
          const on = i.href === '/admin' ? path === '/admin' : path.startsWith(i.href);
          return <Link key={i.href} href={i.href} aria-current={on ? 'page' : undefined}>{i.label}</Link>;
        })}
      </nav>
    </header>
  );
}
