import SiteShell from "@/components/SiteShell";
import { SITE } from "@/lib/site";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <SiteShell>
      <div className="container prose">
        <h1>Terms of use</h1>
        <p className="muted">
          Draft terms. Have a qualified lawyer review them before you launch publicly.
        </p>

        <h2>Using {SITE.name}</h2>
        <p>
          {SITE.name} shows leads taken from public posts. We do not guarantee that a lead is
          genuine, available or will buy.
        </p>

        <h2>Your responsibilities</h2>
        <p>
          Use leads fairly and lawfully. Do not spam people, harass them or sell the lead list to
          others. Respect anyone who asks you to stop contacting them.
        </p>

        <h2>Accounts</h2>
        <p>
          Keep your sign-in details safe. We may suspend accounts that break these terms.
        </p>

        <h2>Changes</h2>
        <p>We may update these terms and the service as {SITE.name} grows.</p>
      </div>
    </SiteShell>
  );
}
