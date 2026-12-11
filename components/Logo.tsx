import Link from "next/link";
import { SITE } from "@/lib/site";

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={light ? "logo logo-light" : "logo"} aria-label={`${SITE.name} home`}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#2563eb" />
        <path d="M8.5 20c0-4.7 3.2-8.4 7.5-8.4s7.5 3.7 7.5 8.4" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="16" cy="21.5" r="2.7" fill="#f97316" />
      </svg>
      <span>{SITE.name}</span>
    </Link>
  );
}
