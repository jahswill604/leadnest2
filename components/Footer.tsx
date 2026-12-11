import Link from "next/link";
import { SITE } from "@/lib/site";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Logo light />
          <p style={{ marginTop: 14, maxWidth: "38ch" }}>
            Fresh requests from real people in {SITE.city}, sent to you when they match your niche.
          </p>
        </div>
        <div>
          <h3>Product</h3>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/niches">Niches</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/faq">FAQ</Link>
        </div>
        <div>
          <h3>Company</h3>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>&copy; {new Date().getFullYear()} {SITE.name}. All rights reserved.</span>
        <span>Public posts only. We never read private groups or pages.</span>
      </div>
    </footer>
  );
}
