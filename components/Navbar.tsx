import Link from "next/link";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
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
          <SignedOut>
            <Link href="/sign-in" className="btn btn-outline hide-sm">
              Log in
            </Link>
            <Link href="/sign-up" className="btn">
              Get started
            </Link>
          </SignedOut>
          <SignedIn>
            <Link href="/dashboard" className="btn">
              Dashboard
            </Link>
            <UserButton />
          </SignedIn>

          <details className="mobile-menu">
            <summary aria-label="Open menu">Menu</summary>
            <div className="mobile-panel card">
              {links.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
              <SignedOut>
                <Link href="/sign-in">Log in</Link>
              </SignedOut>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
