"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HeaderProfileMenu } from "./HeaderProfileMenu";

type Me = {
  id: string;
  email: string;
  name: string | null;
  role?: string;
};

export function HeaderActions({ landing = false }: { landing?: boolean }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined);

  useEffect(() => {
    fetch("/api/v1/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setMe(j?.data ?? null))
      .catch(() => setMe(null));
  }, []);

  if (me === undefined) {
    return (
      <div
        className={`headerActions${landing ? " headerActionsLanding" : ""}`}
        aria-hidden="true"
        style={{ minWidth: landing ? 168 : 120, minHeight: 40 }}
      />
    );
  }

  if (landing) {
    if (!me) {
      return (
        <div className="headerActions headerActionsLanding">
          <Link href="/register" className="headerAuthLink">
            Register
          </Link>
          <Link href="/login" className="btn primary">
            Log in
          </Link>
        </div>
      );
    }
    return (
      <div className="headerActions headerActionsLanding">
        <HeaderProfileMenu me={me} compact />
      </div>
    );
  }

  return (
    <div className="headerActions">
      {me ? (
        <HeaderProfileMenu me={me} />
      ) : (
        <>
          <Link
            href="/login?next=/account/wallet"
            className="headerIconBtn"
            title="Wallet"
            aria-label="Wallet"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path d="M16 12h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </Link>
          <Link href="/login?next=/account" className="headerIconBtn" title="Account" aria-label="Account">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Z" stroke="currentColor" strokeWidth="1.7" />
              <path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </Link>
        </>
      )}
    </div>
  );
}
