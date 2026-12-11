import Link from "next/link";
import Icon from "@/components/Icon";

export const metadata = { title: "Dashboard" };

// Header, tab bar and the onboarding gate come from app/dashboard/layout.tsx.
export default function DashboardPage() {
  return (
    <>
      <h1 className="app-title">Your lead feed</h1>
      <p className="app-sub">Fresh Port Harcourt requests that match your niche will appear here.</p>

      <div className="app-grid">
        <div className="empty">
          <span className="how-ico"><Icon name="inbox" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>No leads yet</h2>
          <p>You are all set. As soon as the next scan finds a match, it shows up here.</p>
          <Link className="btn btn-outline btn-lg" href="/dashboard/settings">See your settings</Link>
        </div>

        <aside className="panel">
          <h3>What happens next</h3>
          <ol className="checklist">
            <li><span className="num">1</span><div><strong>Your niche is saved</strong><p>What you sell or offer.</p></div></li>
            <li><span className="num">2</span><div><strong>Your area is saved</strong><p>Whole city or chosen neighborhoods.</p></div></li>
            <li><span className="num">3</span><div><strong>Wait for the daily scan</strong><p>New matches arrive every 24 hours.</p></div></li>
          </ol>
        </aside>
      </div>
    </>
  );
}
