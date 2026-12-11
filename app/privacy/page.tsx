import SiteShell from "@/components/SiteShell";
import { SITE } from "@/lib/site";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <SiteShell>
      <div className="container prose">
        <h1>Privacy</h1>
        <p className="muted">
          Draft policy. Have a qualified lawyer review it before you launch publicly.
        </p>

        <h2>What we collect</h2>
        <p>
          Your account details (through our sign-in provider), the niche, location and alert choices
          you give us, and the leads you save.
        </p>

        <h2>Where leads come from</h2>
        <p>
          Leads come from public posts. A lead can include a name and a contact that the person
          chose to publish. We show lead contacts only to signed-in users, and we hide leads older
          than 14 days.
        </p>

        <h2>How we use data</h2>
        <p>
          To run {SITE.name}: to match leads to your niche, send you alerts and keep your saved
          leads. We do not sell your personal data.
        </p>

        <h2>Your rights</h2>
        <p>
          You can ask us to access, correct or delete your data. If you are a person named in a
          lead and want it removed, contact us and we will delete it. We follow the Nigeria Data
          Protection Act.
        </p>

        <h2>Contact</h2>
        <p>
          {SITE.contactEmail
            ? `Email ${SITE.contactEmail}.`
            : "Contact details are coming soon."}
        </p>
      </div>
    </SiteShell>
  );
}
