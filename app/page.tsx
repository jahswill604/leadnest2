import Link from "next/link";

export default function Home() {
  return (
    <main className="container" style={{ padding: "48px 16px" }}>
      <h1>LeadNest</h1>
      <p className="muted" style={{ margin: "16px 0 24px" }}>
        Fresh Port Harcourt leads, sent to you when they match your niche.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link className="btn" href="/sign-up">
          Get started
        </Link>
        <Link className="btn btn-outline" href="/sign-in">
          Log in
        </Link>
      </div>
    </main>
  );
}
