"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { APP_NAV, isActive } from "@/lib/app-nav";

// Thumb-reach tab bar for signed-in people on phones (hidden on desktop).
export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="App">
      {APP_NAV.map((t) => (
        <Link key={t.href} href={t.href} aria-current={isActive(pathname, t.href) ? "page" : undefined}>
          <Icon name={t.icon} size={24} />
          <span>{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}
