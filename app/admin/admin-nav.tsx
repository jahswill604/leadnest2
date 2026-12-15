'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SignOut from '@/components/SignOut';
import Icon, { type IconName } from '@/components/Icon';
import './admin-account.css';

// Feature 104. One list of sections, three ways to reach them:
// desktop = navy sidebar with groups, phone = bottom tab bar (4 main sections) plus a "More" sheet for the rest.
// Same pattern as the user app (components/BottomNav.tsx), so the two sides feel like one product.
// Sign out: one button in the sidebar and one row in the phone More sheet (same Clerk sign out as Settings).
type Item = { href: string; label: string; icon: IconName };

const GROUPS: { title: string; items: Item[] }[] = [
  { title: 'Run', items: [
    { href: '/admin', label: 'Engine', icon: 'zap' },
    { href: '/admin/jobs', label: 'Job search', icon: 'search' },
    { href: '/admin/test-niches', label: 'Test niches', icon: 'search' },
  ] },
  { title: 'Leads', items: [
    { href: '/admin/leads', label: 'Leads', icon: 'inbox' },
    { href: '/admin/unclear', label: 'Unclear intent', icon: 'help' },
    { href: '/admin/listing', label: 'Listing', icon: 'check' },
  ] },
  { title: 'People', items: [
    { href: '/admin/users', label: 'Users', icon: 'user' },
    { href: '/admin/activity', label: 'Activity', icon: 'gauge' },
  ] },
  { title: 'System', items: [
    { href: '/admin/keys', label: 'API keys', icon: 'lock' },
    { href: '/admin/settings', label: 'Settings', icon: 'sliders' },
  ] },
];

const ALL = GROUPS.flatMap((g) => g.items);
const find = (href: string) => ALL.find((i) => i.href === href) as Item;
const TABS: Item[] = ['/admin', '/admin/leads', '/admin/users', '/admin/activity'].map(find);
const MORE: Item[] = ALL.filter((i) => !TABS.includes(i));

const isOn = (path: string, href: string) => (href === '/admin' ? path === '/admin' : path === href || path.startsWith(`${href}/`));

export function AdminNav({ unclear = 0, sideBrand, topBrand }: { unclear?: number; sideBrand: ReactNode; topBrand: ReactNode }) {
  const path = usePathname() ?? '';
  const [open, setOpen] = useState(false);
  const moreActive = MORE.some((i) => isOn(path, i.href));

  // Any navigation closes the sheet; Escape closes it too.
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const pill = (i: Item) => (i.href === '/admin/unclear' && unclear > 0 ? <span className="adm-pill" aria-label={`${unclear} waiting`}>{unclear > 99 ? '99+' : unclear}</span> : null);

  return (
    <>
      <aside className="adm-side">
        <div className="adm-side-brand">{sideBrand}<span className="adm-tag">Admin</span></div>
        <nav className="adm-side-nav" aria-label="Admin sections">
          {GROUPS.map((g) => (
            <div className="adm-group" key={g.title}>
              <p className="adm-group-title">{g.title}</p>
              {g.items.map((i) => (
                <Link key={i.href} href={i.href} aria-current={isOn(path, i.href) ? 'page' : undefined}>
                  <Icon name={i.icon} size={20} />
                  <span>{i.label}</span>
                  {pill(i)}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-side-foot">
          <SignOut className="adm-side-signout"><Icon name="lock" size={18} /><span>Sign out</span></SignOut>
          <Link href="/dashboard" className="adm-side-back">
            <span className="adm-flip"><Icon name="arrow" size={18} /></span>
            <span>Back to app</span>
          </Link>
        </div>
      </aside>

      <header className="adm-top">
        <div className="container adm-top-in">
          <div className="adm-top-brand">{topBrand}<span className="adm-tag">Admin</span></div>
          <Link href="/dashboard" className="adm-back">Back to app</Link>
        </div>
      </header>

      <nav className="adm-tabs" aria-label="Admin tabs">
        {TABS.map((i) => (
          <Link key={i.href} href={i.href} aria-current={isOn(path, i.href) ? 'page' : undefined}>
            <span className="adm-tab-ico"><Icon name={i.icon} size={22} /></span>
            <span>{i.label}</span>
          </Link>
        ))}
        <button type="button" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((v) => !v)} data-active={moreActive ? 'true' : undefined}>
          <span className="adm-tab-ico">
            <Icon name="sliders" size={22} />
            {unclear > 0 && <i className="adm-pip" aria-hidden="true" />}
          </span>
          <span>More</span>
        </button>
      </nav>

      {open && (
        <div className="adm-sheet-wrap" role="dialog" aria-modal="true" aria-label="More admin sections">
          <button type="button" className="adm-sheet-backdrop" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="adm-sheet">
            <span className="adm-grab" aria-hidden="true" />
            <ul>
              {MORE.map((i) => (
                <li key={i.href}>
                  <Link href={i.href} aria-current={isOn(path, i.href) ? 'page' : undefined}>
                    <span className="adm-sheet-ico"><Icon name={i.icon} size={20} /></span>
                    <span>{i.label}</span>
                    {pill(i)}
                    <span className="adm-chev"><Icon name="arrow" size={18} /></span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/dashboard">
                  <span className="adm-sheet-ico"><span className="adm-flip"><Icon name="arrow" size={20} /></span></span>
                  <span>Back to app</span>
                  <span className="adm-chev"><Icon name="arrow" size={18} /></span>
                </Link>
              </li>
              <li>
                <SignOut className="adm-sheet-signout">
                  <span className="adm-sheet-ico"><Icon name="lock" size={20} /></span>
                  <span>Sign out</span>
                </SignOut>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
