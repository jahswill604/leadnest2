import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import Logo from "./Logo";

// Header for signed-in app pages (onboarding, dashboard).
// Sign out lives inside the profile button menu: one place only.
export default function AppHeader() {
  return (
    <header className="site-header">
      <div className="container nav">
        <Logo />
        <nav className="nav-links" aria-label="App">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/onboarding">Preferences</Link>
        </nav>
        <div className="nav-actions">
          <UserButton />
        </div>
      </div>
    </header>
  );
}
