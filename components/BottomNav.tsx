"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./Icon";

// Thumb-reach tab bar for signed-in people on phones (hidden on desktop).
const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Leads", icon: "inbox" },
  { href: "/onboarding", label: "Preferences", icon: "user" },
  { href: "/faq", label: "Help", icon: "search" },
];

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="App">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={pathname === t.href ? "page" : undefined}>
          <Icon name={t.icon} size={24} />
          <span>{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}
