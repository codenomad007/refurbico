"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeaderActions } from "./HeaderActions";

export function SiteHeader() {
  const pathname = usePathname() ?? "";
  const isHome = pathname === "/" || pathname === "";

  return (
    <header className="siteHeader">
      <div className="container siteHeaderInner">
        <Link href="/" className="brand" aria-label="Go to Refurbico homepage">
          <div>
            <div className="wordmark" aria-label="Refurbico">
              <span className="wordmarkLine">
                <span className="refur">refur</span>
                <span className="bico">bico</span>
              </span>
              <span className="wordmarkDotWrap" aria-hidden="true">
                <span className="wordmarkDot" />
              </span>
            </div>
            <div className="brandTagline">Sell fast and buy smart.</div>
          </div>
        </Link>

        <div className="headerRight">
          <nav className="nav" aria-label="Primary navigation">
            <Link href="/browse">Browse</Link>
            <Link href="/sell">Sell</Link>
            <Link href="/help">Help</Link>
            {!isHome ? <Link href="/assured">Assured</Link> : null}
          </nav>
          <HeaderActions landing={isHome} />
        </div>
      </div>
    </header>
  );
}
