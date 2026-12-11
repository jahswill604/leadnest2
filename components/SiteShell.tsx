import Link from "next/link";
import { Show } from "@clerk/nextjs";
import Navbar from "./Navbar";
import Footer from "./Footer";

export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
      {/* Phones: a thumb-reach call to action that stays on screen. */}
      <Show when="signed-out">
        <div className="sticky-cta">
          <Link className="btn btn-lg" href="/sign-up">Create free account</Link>
        </div>
      </Show>
      <Show when="signed-in">
        <div className="sticky-cta">
          <Link className="btn btn-lg" href="/dashboard">Go to your dashboard</Link>
        </div>
      </Show>
    </>
  );
}
