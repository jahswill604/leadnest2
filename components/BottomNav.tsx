"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import "./app-nav.css";
import { APP_NAV, isActive } from "@/lib/app-nav";

// Thumb-reach tab bar for signed-in people on phones and tablets (hidden on desktop, where the header has the links).
// Styles live in app-nav.css.
export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="App">
      {APP_NAV.map((t) => (
        <Link key={t.href} href={t.href} aria-current={isActive(pathname, t.href) ? "page" : undefined}>
          <span className="tab-ico">
            <Icon name={t.icon} size={22} />
          </span>
          <span>{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}
