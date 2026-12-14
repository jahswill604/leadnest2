import SiteShell from "@/components/SiteShell";
import { SITE } from "@/lib/site";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <SiteShell>
      <div className="container prose">
        <h1>Privacy</h1>

        <h2>What we collect</h2>
        <p>
          Your account details (through our sign-in provider), the niche, location and lead preferences
          you give us, and the leads you save.
        </p>

        <h2>Where leads come from</h2>
        <p>
          Leads come from public posts. A lead can include a name and a contact that the person
          chose to publish. We show lead contacts only to signed-in users, and we hide leads older
          than 28 days.
        </p>

        <h2>How we use data</h2>
        <p>
          To run {SITE.name}: to match leads to your niche, show them in your dashboard and keep your saved leads. We do not sell your personal data.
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
