import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { getPublicPreviews } from "@/lib/public-preview-data";
import { postedLabel, type PreviewCard } from "@/lib/public-preview";

// Feature 136: up to three real leads for visitors. Only the safe fields in PreviewCard reach the page.
// The button carries no lead id: it goes to the normal sign-up, or to the dashboard for a signed-in person.
function Unlock() {
  return (
    <>
      <Show when="signed-out">
        <Link className="btn pv-btn" href="/sign-up">Unlock Full Lead</Link>
      </Show>
      <Show when="signed-in">
        <Link className="btn pv-btn" href="/dashboard">Unlock Full Lead</Link>
      </Show>
    </>
  );
}

export function PreviewLoading() {
  return <p className="pv-state" role="status">Loading recent requests…</p>;
}

export default async function PublicPreview() {
  let cards: PreviewCard[];
  try {
    cards = await getPublicPreviews();
  } catch (e) {
    console.error("public preview failed", e);
    return (
      <p className="pv-state" role="status">
        We could not load the previews right now. Please refresh in a few minutes.
      </p>
    );
  }

  if (cards.length === 0) {
    return (
      <p className="pv-state">
        No recent request is ready to show yet. New matching opportunities are being collected, so check back soon.
      </p>
    );
  }

  return (
    <>
      <ul className="pv-grid">
        {cards.map((c, i) => (
          <li className="pv-card" key={i}>
            <div className="pv-top">
              <span className="pv-tag">Lead preview</span>
              <span className={`pv-temp ${c.temperature}`}>{c.temperature}</span>
            </div>
            <h3>{c.headline}</h3>
            <p>{c.summary}</p>
            <dl className="pv-facts">
              <div><dt>Category</dt><dd>{c.niche}</dd></div>
              <div><dt>Location</dt><dd>{c.place}</dd></div>
              <div><dt>Freshness</dt><dd><time dateTime={c.postedAt}>{postedLabel(c.postedAt)}</time></dd></div>
              <div><dt>Intent score</dt><dd>{c.score} out of 100</dd></div>
            </dl>
            <Unlock />
          </li>
        ))}
      </ul>
      <p className="pv-note">
        Full details open after sign-up, for the niches and area on your account. A request may already have been
        answered, and not every request becomes a customer.
      </p>
    </>
  );
}
