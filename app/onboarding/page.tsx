import AppHeader from "@/components/AppHeader";
import Icon from "@/components/Icon";

export const metadata = { title: "Onboarding" };

export default function OnboardingPage() {
  return (
    <>
      <AppHeader />
      <main className="container app-main">
        <h1 className="app-title">Welcome to LeadNest</h1>
        <p className="app-sub">Your account is ready.</p>
        <div className="empty" style={{ marginTop: 28, maxWidth: 640 }}>
          <span className="how-ico"><Icon name="user" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>Setting up your niche is next</h2>
          <p>Soon you will choose what you sell and where you work here, in four short steps.</p>
        </div>
      </main>
    </>
  );
}
