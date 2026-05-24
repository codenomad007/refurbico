/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function WalletPage() {
  const router = useRouter();
  const [balancePaise, setBalancePaise] = useState<number | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadErr(null);
    fetch("/api/v1/wallet", { credentials: "include" })
      .then(async (r) => {
        if (cancelled) return;
        if (r.status === 401) {
          router.replace("/login?next=/account/wallet");
          return;
        }
        if (!r.ok) {
          setLoadErr("Could not load wallet.");
          setBalancePaise(null);
          return;
        }
        const j = await r.json().catch(() => null);
        if (cancelled) return;
        if (j?.data?.balancePaise != null) setBalancePaise(j.data.balancePaise);
        else setLoadErr("Unexpected wallet response.");
      })
      .catch(() => {
        if (!cancelled) setLoadErr("Network error.");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const inr =
    balancePaise == null
      ? "—"
      : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(balancePaise / 100);

  return (
    <div className="container" style={{ maxWidth: 720 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>Wallet</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Balance is stored in paise internally; shown in rupees here. Top-ups and payouts come with payments
          integration.
        </p>
        <div className="panel" style={{ marginTop: 14 }}>
          <div className="rowTitle">Available balance</div>
          {loadErr ? (
            <p className="muted" style={{ marginTop: 8, color: "var(--accent)" }}>
              {loadErr}{" "}
              <button type="button" className="btn" style={{ marginLeft: 8 }} onClick={() => window.location.reload()}>
                Retry
              </button>
            </p>
          ) : null}
          <div className="listingPrice" style={{ marginTop: 8 }}>
            <span className="accent">{inr}</span>
          </div>
        </div>
        <div className="muted" style={{ marginTop: 14, fontSize: 13 }}>
          <Link href="/account">← Back to account</Link>
        </div>
      </section>
    </div>
  );
}
