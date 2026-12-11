"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "./app-nav.css";
import { APP_NAV, isActive } from "@/lib/app-nav";

// Desktop header links for signed-in pages, with the current page marked.
export default function AppNav() {
  const pathname = usePathname();
  return (
    <nav className="nav-links" aria-label="App">
      {APP_NAV.map((n) => (
        <Link key={n.href} href={n.href} aria-current={isActive(pathname, n.href) ? "page" : undefined}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
