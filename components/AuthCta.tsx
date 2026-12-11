import Link from "next/link";
import { Show } from "@clerk/nextjs";

// The one place that decides which main button a visitor sees.
// Signed out: create an account. Signed in: go to the dashboard (never "Create account").
export default function AuthCta({
  large = true,
  secondary,
  onNavy = false,
}: {
  large?: boolean;
  secondary?: { href: string; label: string };
  onNavy?: boolean;
}) {
  const size = large ? "btn btn-lg" : "btn";
  const sec = onNavy ? "btn btn-ghost-light" : "btn btn-outline";
  return (
    <div className="btn-row">
      <Show when="signed-out">
        <Link className={size} href="/sign-up">
          Create free account
        </Link>
      </Show>
      <Show when="signed-in">
        <Link className={size} href="/dashboard">
          Go to your dashboard
        </Link>
      </Show>
      {secondary ? (
        <Link className={`${sec}${large ? " btn-lg" : ""}`} href={secondary.href}>
          {secondary.label}
        </Link>
      ) : null}
    </div>
  );
}
