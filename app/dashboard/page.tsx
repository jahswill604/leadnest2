import { UserButton } from "@clerk/nextjs";

export const metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <main className="container" style={{ padding: "24px 16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontSize: "1.6rem" }}>Dashboard</h1>
        <UserButton />
      </div>
      <p className="muted" style={{ marginTop: 16 }}>
        You are signed in. The lead feed is built in a later step.
      </p>
    </main>
  );
}
