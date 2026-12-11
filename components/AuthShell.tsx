import Logo from "./Logo";
import Icon from "./Icon";

const POINTS = [
  "Fresh requests from the last 14 days, checked every day",
  "Every lead shows the contact written in the post",
  "Alerts only for the niche and area you choose",
];

export default function AuthShell({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-side">
        <Logo light />
        <div>
          <h2>{heading}</h2>
          <ul className="auth-points">
            {POINTS.map((p) => (
              <li key={p}>
                <Icon name="check" size={20} />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p style={{ color: "var(--on-navy-muted)", fontSize: "0.92rem" }}>Public posts only. Free while in beta.</p>
      </aside>
      <div>
        <div className="auth-top">
          <Logo />
        </div>
        <main className="auth-main">{children}</main>
      </div>
    </div>
  );
}
