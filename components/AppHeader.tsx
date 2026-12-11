import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { SITE } from "@/lib/site";

// Header for signed-in pages (onboarding, dashboard).
// The profile button already has Sign out inside its menu, so there is no second Sign out button.
export default function AppHeader() {
  return (
    <header className="site-header">
      <div className="container nav">
        <Link href="/" className="logo">
          {SITE.name}
        </Link>
        <div className="nav-actions">
          <UserButton />
        </div>
      </div>
    </header>
  );
}
