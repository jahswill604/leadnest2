import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./tokens.css";
import "./globals.css";
import "./public-v4.css";

// One clean, modern sans (chosen with the UI UX Pro Max skill for B2B SaaS).
// next/font self-hosts it, so it is fast and causes no layout shift.
const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LeadNest",
    template: "%s | LeadNest",
  },
  description:
    "LeadNest finds fresh requests from real people in Port Harcourt and shows you the ones that match your niche.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
  viewportFit: "cover",
  themeColor: "#e4edff",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider appearance={{ variables: { colorPrimary: "#2563eb", borderRadius: "0.625rem" } }}>
      <html lang="en" className={sans.variable}>
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
