'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon, { type IconName } from '@/components/Icon';

// Feature 104: admin navigation. Wide screens: a navy sidebar with the sections in four groups. Phones: a slim top bar, a bottom tab
// bar with the four sections used most (Engine, Leads, Unclear, Users) and a More sheet with the rest. The Unclear tab shows how many
// leads wait for the owner. Same links as before; only the way they are laid out changed.
type Item = { href: string; label: string; icon: IconName };

const GROUPS: { title: string; items: Item[] }[] = [
  { title: 'Overview', items: [{ href: '/admin', label: 'Engine', icon: 'gauge' }] },
  {
    title: 'Leads',
    items: [
      { href: '/admin/leads', label: 'Leads', icon: 'inbox' },
      { href: '/admin/unclear', label: 'Unclear intent', icon: 'help' },
      { href: '/admin/test-niches', label: 'Test niches', icon: 'search' },
    ],
  },
  {
    title: 'People',
    items: [
      { href: '/admin/users', label: 'Users', icon: 'user' },
      { href: '/admin/activity', label: 'Activity', icon: 'clock' },
    ],
  },
  {
    title: 'System',
    items: [
      { href: '/admin/keys', label: 'API keys', icon: 'lock' },
      { href: '/admin/settings', label: 'Settings', icon: 'sliders' },
    ],
  },
];

const ALL = GROUPS.flatMap((g) => g.items);
const TABS = ['/admin', '/admin/leads', '/admin/unclear', '/admin/users'].map((h) => ALL.find((i) => i.href === h)!);
const MORE = ALL.filter((i) => !TABS.includes(i));

export function AdminNav({ unclear = 0 }: { unclear?: number }) {
  const path = usePathname() ?? '';
  const [more, setMore] = useState(false);

  const on = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));
  const here = ALL.find((i) => on(i.href));
  const moreOn = MORE.some((i) => on(i.href));

  // The sheet closes when the page changes, and on Escape.
  useEffect(() => {
    setMore(false);
  }, [path]);
  useEffect(() => {
    if (!more) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMore(false);
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [more]);

  const badge = (href: string) =>
    href === '/admin/unclear' && unclear > 0 ? <span className="adm-pill">{unclear > 99 ? '99+' : unclear}</span> : null;

  return (
    <>
      <aside className="adm-side" aria-label="Admin sections">
        <div className="adm-side-brand">
          <span className="adm-mark" aria-hidden="true">L</span>
          <strong>LeadNest</strong>
          <small>Admin</small>
        </div>
        {GROUPS.map((g) => (
          <div className="adm-group" key={g.title}>
            <p className="adm-group-t">{g.title}</p>
            {g.items.map((i) => (
              <Link key={i.href} href={i.href} className="adm-side-link" aria-current={on(i.href) ? 'page' : undefined}>
                <Icon name={i.icon} size={20} />
                <span>{i.label}</span>
                {badge(i.href)}
              </Link>
            ))}
          </div>
        ))}
        <Link href="/dashboard" className="adm-side-back">
          <span aria-hidden="true">&larr;</span> Back to app
        </Link>
      </aside>

      <header className="adm-top">
        <div className="adm-top-in">
          <span className="adm-mark" aria-hidden="true">L</span>
          <strong className="adm-brand">{here ? here.label : 'LeadNest admin'}</strong>
          <Link href="/dashboard" className="adm-back">Back to app</Link>
        </div>
      </header>

      <nav className="adm-tabs" aria-label="Admin sections">
        {TABS.map((i) => (
          <Link key={i.href} href={i.href} className="adm-tab" aria-current={on(i.href) ? 'page' : undefined}>
            <span className="adm-tab-ico">
              <Icon name={i.icon} size={22} />
              {badge(i.href)}
            </span>
            <span>{i.label === 'Unclear intent' ? 'Unclear' : i.label}</span>
          </Link>
        ))}
        <button
          type="button"
          className="adm-tab"
          aria-expanded={more}
          aria-haspopup="dialog"
          aria-current={moreOn ? 'page' : undefined}
          onClick={() => setMore((m) => !m)}
        >
          <span className="adm-tab-ico">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
          </span>
          <span>More</span>
        </button>
      </nav>

      {more ? (
        <>
          <button type="button" className="adm-scrim" aria-label="Close menu" onClick={() => setMore(false)} />
          <div className="adm-sheet" role="dialog" aria-label="More admin sections">
            <div className="adm-sheet-head">
              <strong>More</strong>
              <button type="button" className="adm-sheet-x" onClick={() => setMore(false)}>Done</button>
            </div>
            {MORE.map((i) => (
              <Link key={i.href} href={i.href} className="adm-sheet-link" aria-current={on(i.href) ? 'page' : undefined}>
                <Icon name={i.icon} size={22} />
                <span>{i.label}</span>
              </Link>
            ))}
            <Link href="/dashboard" className="adm-sheet-link adm-sheet-back">
              <Icon name="arrow" size={22} />
              <span>Back to app</span>
            </Link>
          </div>
        </>
      ) : null}
    </>
  );
}
