"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Stats = {
  listings: number;
  users: number;
  bids: number;
  acceptedBids: number;
  reservedListings: number;
};

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/admin/stats", { credentials: "include" })
      .then(async (r) => {
        if (r.status === 401) {
          if (!cancelled) window.location.assign("/login?next=/admin");
          return;
        }
        if (r.status === 403) {
          if (!cancelled) setErr("You need an admin account to view this dashboard.");
          return;
        }
        const j = await r.json().catch(() => null);
        if (!cancelled && j?.data) setStats(j.data);
      })
      .catch(() => {
        if (!cancelled) setErr("Could not load stats.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (err) {
    return (
      <div className="panel" style={{ marginTop: 14 }}>
        <div className="rowTitle">Access</div>
        <p className="muted" style={{ marginTop: 8, lineHeight: 1.7 }}>
          {err}
        </p>
        <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>
          Sign in as <span className="accent">help@refurbico.com</span> (seeded admin) to continue.
        </p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="panel" style={{ marginTop: 14 }}>
        <div className="muted">Loading dashboard…</div>
      </div>
    );
  }

  return (
    <div className="browseLayout" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginTop: 14 }}>
      {(
        [
          ["Listings", stats.listings, "/admin/listings"],
          ["Users", stats.users, "/admin/users"],
          ["Bids (all)", stats.bids, "/admin/bids"],
          ["Accepted bids", stats.acceptedBids, "/admin/bids"],
          ["Reserved / deal", stats.reservedListings, "/admin/sold"]
        ] as const
      ).map(([label, n, href]) => (
        <Link key={label} href={href} className="card" style={{ padding: 14, textDecoration: "none", color: "inherit" }}>
          <div className="muted" style={{ fontSize: 12, fontWeight: 800 }}>
            {label}
          </div>
          <div style={{ fontSize: 28, fontWeight: 1000, marginTop: 6 }}>{n}</div>
        </Link>
      ))}
    </div>
  );
}
