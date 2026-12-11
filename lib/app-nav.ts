import type { IconName } from "@/components/Icon";

// One list drives both the desktop header links and the phone tab bar.
// Leads is only active on /dashboard itself; the others are active on their own pages.
export const APP_NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Leads", icon: "inbox" },
  { href: "/dashboard/saved", label: "Saved", icon: "check" },
  { href: "/dashboard/settings", label: "Settings", icon: "user" },
  { href: "/faq", label: "Help", icon: "search" },
];

export function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
