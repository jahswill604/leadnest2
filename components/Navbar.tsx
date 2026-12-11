import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { SITE } from "@/lib/site";

const links = [
  { href: "/#how", label: "How it works" },
  { href: "/#niches", label: "Niches" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#contact", label: "Contact" },
];

export default function Navbar() {
  return (
    <header className="site-header">
      <div className="container nav">
        <Link href="/" className="logo">
          {SITE.name}
        </Link>

        <nav className="nav-links" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="nav-actions">
          <Show when="signed-out">
            <Link href="/sign-in" className="btn btn-outline hide-sm">
              Log in
            </Link>
            <Link href="/sign-up" className="btn">
              Get started
            </Link>
          </Show>
          <Show when="signed-in">
            <Link href="/dashboard" className="btn">
              Dashboard
            </Link>
            <UserButton />
          </Show>

          <details className="mobile-menu">
            <summary aria-label="Open menu">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </summary>
            <div className="mobile-panel card">
              {links.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
              <Show when="signed-out">
                <Link href="/sign-in">Log in</Link>
              </Show>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
