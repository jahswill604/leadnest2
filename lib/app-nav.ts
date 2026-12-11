import type { IconName } from "@/components/Icon";

// One list drives both the desktop header links and the phone tab bar.
// Leads is only active on /dashboard itself; the others are active on their own pages.
// Keep this to 5 items or fewer: the tab bar gives every item an equal share of the width.
export const APP_NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Leads", icon: "inbox" },
  { href: "/dashboard/saved", label: "Saved", icon: "bookmark" },
  { href: "/dashboard/settings", label: "Settings", icon: "sliders" },
  { href: "/faq", label: "Help", icon: "help" },
];

export function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
