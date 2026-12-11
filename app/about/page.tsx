import SiteShell from "@/components/SiteShell";
import { SITE } from "@/lib/site";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <SiteShell>
      <div className="container prose">
        <h1>About {SITE.name}</h1>
        <p>
          Good leads go cold fast. Someone posts that they need a flat, a car or a service, and by
          the time you see it, three other sellers have already called.
        </p>
        <p>
          {SITE.name} watches public listings in {SITE.city} every day, keeps only fresh leads that
          show a real contact, and tells you when one matches your niche.
        </p>
        <h2>What we do not do</h2>
        <p>
          We read public posts only. We do not log in to private groups, and we do not guess or
          invent contact details.
        </p>
      </div>
    </SiteShell>
  );
}
