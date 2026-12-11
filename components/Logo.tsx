import Link from "next/link";
import { SITE } from "@/lib/site";

export default function Logo() {
  return (
    <Link href="/" className="logo" aria-label={`${SITE.name} home`}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" style={{ fill: "var(--brand)" }} />
        <path
          d="M8.5 20c0-4.7 3.2-8.4 7.5-8.4s7.5 3.7 7.5 8.4"
          fill="none"
          strokeWidth="2.6"
          strokeLinecap="round"
          style={{ stroke: "var(--on-brand)" }}
        />
        <circle cx="16" cy="21.5" r="2.7" style={{ fill: "var(--on-brand)" }} />
      </svg>
      <span>{SITE.name}</span>
    </Link>
  );
}
