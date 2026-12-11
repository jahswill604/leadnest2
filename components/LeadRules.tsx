export default function LeadRules() {
  return (
    <div className="split">
      <div>
        <h3>What we keep</h3>
        <ul className="rule-list rule-kept">
          <li>Requests from real people</li>
          <li>Posts from the last 14 days</li>
          <li>Posts that show a phone, WhatsApp or email written by the poster</li>
          <li>Requests that match a niche you picked</li>
        </ul>
      </div>
      <div>
        <h3>What we leave out</h3>
        <ul className="rule-list rule-out">
          <li>Agent, developer and brand adverts</li>
          <li>Listings that are selling, not asking</li>
          <li>Posts with no contact or no date</li>
          <li>Anything private, or behind a login</li>
        </ul>
      </div>
    </div>
  );
}
