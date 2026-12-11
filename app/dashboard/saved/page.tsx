import Link from "next/link";
import Icon from "@/components/Icon";

export const metadata = { title: "Saved leads" };

// Placeholder. The real saved list (saved, contacted, won, lost) is chunk 21.
export default function SavedPage() {
  return (
    <>
      <h1 className="app-title">Saved leads</h1>
      <p className="app-sub">Leads you save, and where each one stands.</p>
      <div className="empty">
        <span className="how-ico"><Icon name="check" size={26} /></span>
        <h2 style={{ fontSize: "1.4rem" }}>Nothing saved yet</h2>
        <p>When leads arrive, tap Save on the ones you want to follow up. They will be listed here.</p>
        <Link className="btn btn-outline btn-lg" href="/dashboard">Back to your leads</Link>
      </div>
    </>
  );
}
