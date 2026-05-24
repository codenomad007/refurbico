"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function SellGate() {
  const pathname = usePathname();
  const [loggedIn, setLoggedIn] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    fetch("/api/v1/me", { credentials: "include" })
      .then((r) => setLoggedIn(r.ok))
      .catch(() => setLoggedIn(false));
  }, []);

  if (loggedIn === undefined || loggedIn) return null;

  return (
    <div className="panel" style={{ marginBottom: 14 }}>
      <div className="rowTitle">Log in to post ads</div>
      <p className="muted" style={{ marginTop: 6, lineHeight: 1.7, fontSize: 14 }}>
        Posting listings requires an account (trust &amp; moderation).
      </p>
      <Link className="btn primary" href={`/login?next=${encodeURIComponent(pathname ?? "/sell")}`}>
        Log in or sign up
      </Link>
    </div>
  );
}
