const samples = [
  {
    tone: "hot",
    label: "Hot lead",
    age: "2 hours ago",
    text: "Looking for a 2-bedroom flat to rent around GRA. Budget is 2.5m a year. Please call me.",
    area: "GRA",
    niche: "Real estate",
    contact: "Phone in the post",
  },
  {
    tone: "warm",
    label: "Warm lead",
    age: "Yesterday",
    text: "Need a reliable plumber in Rumuokoro this week. WhatsApp me.",
    area: "Rumuokoro",
    niche: "Home services",
    contact: "WhatsApp in the post",
  },
  {
    tone: "hot",
    label: "Hot lead",
    age: "3 days ago",
    text: "Anyone selling a clean used Camry? Port Harcourt. Ready to pay cash this month.",
    area: "Port Harcourt",
    niche: "Cars",
    contact: "Phone in the post",
  },
];

export default function LeadPreview() {
  return (
    <div>
      <p className="preview-label">Sample leads, for illustration</p>
      <div className="lead-stack">
        {samples.map((s) => (
          <article className="lead" key={s.text}>
            <div className="lead-top">
              <span className={`badge badge-${s.tone}`}>{s.label}</span>
              <span className="lead-age">{s.age}</span>
            </div>
            <p className="lead-text">{s.text}</p>
            <div className="lead-meta">
              <span>{s.niche}</span>
              <span>{s.area}</span>
              <span>{s.contact}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
