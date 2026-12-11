import Link from "next/link";
import { SITE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="logo">{SITE.name}</div>
          <p className="muted" style={{ marginTop: 8 }}>
            Fresh {SITE.city} leads, sent to you when they match your niche.
          </p>
        </div>
        <div>
          <h3>Product</h3>
          <Link href="/#how">How it works</Link>
          <Link href="/#niches">Niches</Link>
          <Link href="/#pricing">Pricing</Link>
          <Link href="/#faq">FAQ</Link>
        </div>
        <div>
          <h3>Company</h3>
          <Link href="/about">About</Link>
          <Link href="/#contact">Contact</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
      <div className="container muted footer-bottom">
        &copy; {new Date().getFullYear()} {SITE.name}. All rights reserved.
      </div>
    </footer>
  );
}
