import Icon from "./Icon";

const KEPT = [
  "Requests from real people",
  "Posts from the last 28 days",
  "Posts that show a phone, WhatsApp or email written by the poster",
  "Requests that match a niche you picked",
];
const OUT = [
  "Agent, developer and brand adverts",
  "Listings that are selling, not asking",
  "Posts with no contact or no date",
  "Weak leads that score below 50",
  "Anything private, or behind a login",
];

export default function LeadRules() {
  return (
    <div className="split">
      <div className="rule-card rule-card--kept">
        <h3>What we keep</h3>
        <ul className="rule-list">
          {KEPT.map((t) => (
            <li key={t}>
              <span className="tick"><Icon name="check" size={14} /></span>
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className="rule-card">
        <h3>What we leave out</h3>
        <ul className="rule-list">
          {OUT.map((t) => (
            <li key={t}>
              <span className="cross"><Icon name="x" size={14} /></span>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
