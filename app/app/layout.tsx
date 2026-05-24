import type { Metadata } from "next";
import "./globals.css";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";

export const metadata: Metadata = {
  title: "Refurbico — Sell fast and buy smart",
  description:
    "Sell fast and buy smart. Direct chat or Refurbico Assured with inspection, payment protection, and delivery."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="siteShell">
          <SiteHeader />
          <main className="siteMain">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}

