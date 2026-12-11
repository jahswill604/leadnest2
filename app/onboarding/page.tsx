import AppHeader from "@/components/AppHeader";

export const metadata = { title: "Onboarding" };

export default function OnboardingPage() {
  return (
    <>
      <AppHeader />
      <main className="container" style={{ padding: "24px 16px" }}>
        <h1 style={{ fontSize: "1.6rem" }}>Welcome to LeadNest</h1>
        <p className="muted" style={{ marginTop: 16 }}>
          Your account is ready. Picking your niche and location is built in the next phase.
        </p>
      </main>
    </>
  );
}
