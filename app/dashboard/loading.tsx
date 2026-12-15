import "@/components/feed-v2.css";

// Shown while a dashboard page loads: a few grey card shapes instead of a blank screen.
export default function Loading() {
  return (
    <div className="fv" aria-busy="true" aria-label="Loading">
      <div className="sk" style={{ height: 18, width: "55%", marginBottom: 12 }} />
      <div className="sk" style={{ height: 68, borderRadius: 16, marginBottom: 14 }} />
      <div style={{ display: "grid", gap: 14 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="sk-card">
            <div style={{ display: "flex", gap: 12 }}>
              <div className="sk" style={{ width: 44, height: 44 }} />
              <div style={{ flex: 1, display: "grid", gap: 8 }}>
                <div className="sk" style={{ height: 14, width: "60%" }} />
                <div className="sk" style={{ height: 12, width: "40%" }} />
              </div>
            </div>
            <div className="sk" style={{ height: 14 }} />
            <div className="sk" style={{ height: 14, width: "85%" }} />
            <div className="sk" style={{ height: 48, borderRadius: 12 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
