import Link from "next/link";

export default function CtaBand() {
  return (
    <section className="container">
      <div className="cta-band">
        <h2>Reply to the next lead before anyone else does</h2>
        <p>Create a free account, choose your niche, and we will alert you when a matching request appears.</p>
        <Link className="btn btn-light btn-lg" href="/sign-up">
          Create free account
        </Link>
      </div>
    </section>
  );
}
