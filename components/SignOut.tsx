"use client";

import type { ReactNode } from "react";
import { SignOutButton } from "@clerk/nextjs";

// The one sign out used outside Settings (the admin menu). Same Clerk call and same landing page (/) as the Sign out button in Settings.
export default function SignOut({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <SignOutButton redirectUrl="/">
      <button type="button" className={className}>{children}</button>
    </SignOutButton>
  );
}
