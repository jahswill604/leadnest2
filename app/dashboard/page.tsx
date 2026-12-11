import AppHeader from "@/components/AppHeader";

export const metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <AppHeader />
      <main className="container" style={{ padding: "24px 16px" }}>
        <h1 style={{ fontSize: "1.6rem" }}>Dashboard</h1>
        <p className="muted" style={{ marginTop: 16 }}>
          You are signed in. The lead feed is built in a later step.
        </p>
      </main>
    </>
  );
}
