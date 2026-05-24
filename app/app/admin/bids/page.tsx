"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Row = {
  id: string;
  amount: number;
  status: string;
  type: string;
  createdAt: string;
  listingTitle: string;
  listingSlug: string;
  buyerEmail: string;
};

export default function AdminBidsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/admin/bids", { credentials: "include" })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.assign("/login?next=/admin/bids");
          return;
        }
        if (r.status === 403) {
          if (!cancelled) setErr("Admin only.");
          return;
        }
        const j = await r.json().catch(() => null);
        if (!cancelled) setRows((j?.data ?? []) as Row[]);
      })
      .catch(() => {
        if (!cancelled) setErr("Failed to load.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (err) {
    return (
      <div className="panel" style={{ marginTop: 14 }}>
        <p className="muted">{err}</p>
      </div>
    );
  }
  if (!rows) {
    return (
      <div className="panel" style={{ marginTop: 14 }}>
        <div className="muted">Loading…</div>
      </div>
    );
  }

  return (
    <div className="panel" style={{ marginTop: 14, overflowX: "auto" }}>
      <div className="rowTitle">Bids</div>
      <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>
        {rows.length} loaded (latest 200). Includes all statuses.
      </p>
      <table className="helpTable" style={{ width: "100%", marginTop: 12, fontSize: 13 }}>
        <thead>
          <tr>
            <th className="helpTh">Listing</th>
            <th className="helpTh">Buyer</th>
            <th className="helpTh">Amount</th>
            <th className="helpTh">Status</th>
            <th className="helpTh">Type</th>
          </tr>
        </thead>
        <tbody className="muted">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="helpTd">
                <Link href={`/listing/${encodeURIComponent(r.listingSlug)}`} className="accent" style={{ fontWeight: 800 }}>
                  {r.listingTitle}
                </Link>
              </td>
              <td className="helpTd">{r.buyerEmail}</td>
              <td className="helpTd">₹{r.amount}</td>
              <td className="helpTd">{r.status}</td>
              <td className="helpTd">{r.type}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
