import { Show } from "@clerk/nextjs";
import AuthCta from "./AuthCta";

export default function CtaBand() {
  return (
    <section className="container cta-wrap">
      <div className="cta-band">
        <div>
          <Show when="signed-out">
            <h2>Reply to the next lead before anyone else does</h2>
            <p>Create a free account, choose your niche, and see matching requests as soon as we find them.</p>
          </Show>
          <Show when="signed-in">
            <h2>Your next lead is on its way</h2>
            <p>Open your dashboard to see the latest leads that match your niche.</p>
          </Show>
        </div>
        <AuthCta onNavy />
      </div>
    </section>
  );
}
