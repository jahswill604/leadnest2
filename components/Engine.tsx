import Icon, { type IconName } from "./Icon";

// The hero visual: the real pipeline every post goes through.
// It shows how LeadNest works, with the true rules, and no invented leads.
const STAGES: { icon: IconName; title: string; text: string }[] = [
  { icon: "search", title: "Scan public requests", text: "Fresh posts from people in Port Harcourt asking to buy, rent or hire." },
  { icon: "shield", title: "Check every post", text: "A request, not an advert, posted in the last 28 days, with a contact written in it." },
  { icon: "gauge", title: "Score from 0 to 100", text: "Action, urgency, budget, area and freshness decide the score." },
  { icon: "inbox", title: "Show you the matches", text: "Only leads that fit your niche and your area reach your dashboard." },
];

export default function Engine() {
  return (
    <div className="engine" role="group" aria-label="How a request becomes a lead">
      <div className="engine-head">
        <span className="engine-title">The LeadNest engine</span>
        <span className="engine-live">
          <span className="pulse-dot" aria-hidden="true" />
          Scans every 24 hours
        </span>
      </div>
      <ol className="pipe">
        {STAGES.map((s, i) => (
          <li className={`pipe-step${i === STAGES.length - 1 ? " pipe-step--last" : ""}`} key={s.title}>
            <span className="pipe-ico">
              <Icon name={s.icon} size={22} />
            </span>
            <div>
              <strong>{s.title}</strong>
              <span>{s.text}</span>
            </div>
          </li>
        ))}
      </ol>
      <div className="scale">
        <p className="scale-label">Every lead is labelled by freshness</p>
        <div className="scale-bar">
          <div className="scale-seg scale-seg--hot"><strong>Hot</strong>Up to 7 days</div>
          <div className="scale-seg scale-seg--warm"><strong>Warm</strong>8 to 14 days</div>
          <div className="scale-seg scale-seg--cold"><strong>Cold</strong>15 to 28 days</div>
        </div>
      </div>
    </div>
  );
}
