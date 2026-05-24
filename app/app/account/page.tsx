/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Me = {
  id: string;
  email: string;
  name: string | null;
  city: string | null;
  state: string | null;
};

export default function AccountPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadErr(null);
    fetch("/api/v1/me", { credentials: "include" })
      .then(async (r) => {
        if (cancelled) return;
        if (r.status === 401) {
          router.replace("/login?next=/account");
          return;
        }
        if (!r.ok) {
          setLoadErr("Could not load your account. Try again.");
          setMe(null);
          return;
        }
        const j = await r.json().catch(() => null);
        if (cancelled) return;
        if (!j?.data) {
          setLoadErr("Unexpected response from server.");
          setMe(null);
          return;
        }
        setMe(j.data);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadErr("Network error. Check your connection.");
          setMe(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (me === undefined) {
    return (
      <div className="container" style={{ maxWidth: 720 }}>
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="container" style={{ maxWidth: 720 }}>
        <section className="hero" style={{ marginTop: 10 }}>
          <h1 style={{ marginTop: 0 }}>Account</h1>
          {loadErr ? (
            <div className="panel" style={{ marginTop: 12 }}>
              <p className="muted" style={{ lineHeight: 1.7 }}>
                {loadErr}
              </p>
              <button type="button" className="btn primary" style={{ marginTop: 12 }} onClick={() => window.location.reload()}>
                Retry
              </button>
            </div>
          ) : null}
        </section>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 720 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>Account</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Profile, listings, and wallet are grouped here (MVP shell).
        </p>

        <div className="cardGrid" style={{ marginTop: 16 }}>
          <Link href="/account/profile" className="card" style={{ textDecoration: "none", color: "inherit" }}>
            <div className="cardTitle">Profile &amp; settings</div>
            <div className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
              {me.name ?? "Add your name"} · {me.email}
              <br />
              {me.city || me.state ? (
                <>
                  {me.city ?? ""}
                  {me.city && me.state ? ", " : ""}
                  {me.state ?? ""}
                </>
              ) : (
                "Add city/state (coming soon)"
              )}
            </div>
          </Link>
          <Link href="/account/listings" className="card" style={{ textDecoration: "none", color: "inherit" }}>
            <div className="cardTitle">My ads</div>
            <div className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
              View and manage listings you posted.
            </div>
          </Link>
          <Link href="/account/wallet" className="card" style={{ textDecoration: "none", color: "inherit" }}>
            <div className="cardTitle">Wallet</div>
            <div className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
              Balance and transactions for Assured / payouts (expanded next).
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
