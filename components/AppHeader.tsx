import Link from "next/link";
import { SignOutButton, UserButton } from "@clerk/nextjs";
import { SITE } from "@/lib/site";

// Header for signed-in pages (onboarding, dashboard). Always shows a way to sign out.
export default function AppHeader() {
  return (
    <header className="site-header">
      <div className="container nav">
        <Link href="/" className="logo">
          {SITE.name}
        </Link>
        <div className="nav-actions">
          <SignOutButton redirectUrl="/">
            <button type="button" className="btn btn-outline">
              Sign out
            </button>
          </SignOutButton>
          <UserButton />
        </div>
      </div>
    </header>
  );
}
