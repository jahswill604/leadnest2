import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { NAV_LINKS } from "@/lib/site";
import Logo from "./Logo";
import NavLinks from "./NavLinks";
import MobileMenu from "./MobileMenu";

export default function Navbar() {
  return (
    <header className="site-header">
      <div className="container nav">
        <Logo />

        <nav className="nav-links" aria-label="Main">
          <NavLinks links={NAV_LINKS} />
        </nav>

        <div className="nav-actions">
          <Show when="signed-out">
            <Link href="/sign-in" className="btn btn-outline hide-sm">
              Log in
            </Link>
            <Link href="/sign-up" className="btn hide-xs">
              Get started
            </Link>
            <MobileMenu links={NAV_LINKS} />
          </Show>

          {/* Signed-in people get a clean bar: just Dashboard. Sign out lives in Settings only. */}
          <Show when="signed-in">
            <Link href="/dashboard" className="btn">
              Dashboard
            </Link>
          </Show>
        </div>
      </div>
    </header>
  );
}
