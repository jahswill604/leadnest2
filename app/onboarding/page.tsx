import AppHeader from "@/components/AppHeader";
import OnboardingWizard from "@/components/OnboardingWizard";

export const metadata = { title: "Set up your leads" };

export default function OnboardingPage() {
  return (
    <>
      <AppHeader />
      <main className="container app-main">
        <OnboardingWizard />
      </main>
    </>
  );
}
