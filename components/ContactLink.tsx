"use client";

import type { ReactNode } from "react";
import { markContacted } from "@/app/dashboard/lead-actions";

// Feature 100: a contact button (Call, WhatsApp, profile). Tapping it opens the link as before and also marks the lead Contacted.
// Marking happens in the background; if it fails nothing changes for the person.
export default function ContactLink({
  leadId,
  href,
  className,
  newTab,
  children,
}: {
  leadId: string;
  href: string;
  className: string;
  newTab: boolean;
  children: ReactNode;
}) {
  return (
    <a
      className={className}
      href={href}
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
      onClick={() => {
        markContacted(leadId).catch(() => {});
      }}
    >
      {children}
    </a>
  );
}
