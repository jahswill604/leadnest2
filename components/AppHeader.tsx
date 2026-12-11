import { UserButton } from "@clerk/nextjs";
import Logo from "./Logo";
import AppNav from "./AppNav";
import BottomNav from "./BottomNav";

// Header for signed-in app pages (onboarding and everything under /dashboard).
// Desktop: links in the header. Phone: tab bar at the bottom (thumb reach).
// Sign out lives inside the profile button menu: one place only.
export default function AppHeader() {
  return (
    <>
      <header className="site-header">
        <div className="container nav">
          <Logo />
          <AppNav />
          <div className="nav-actions">
            <UserButton />
          </div>
        </div>
      </header>
      <BottomNav />
    </>
  );
}
