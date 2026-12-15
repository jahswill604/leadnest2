"use client";

import { useRouter } from "next/navigation";

// Feature 103: goes back to where the person came from (the feed with its filters, or Saved). With no history, opens the feed.
export default function BackLink({ fallback = "/dashboard" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="ld-back"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
    >
      <span aria-hidden="true">←</span> Back to leads
    </button>
  );
}
