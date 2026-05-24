"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Row = {
  id: string;
  slug: string;
  title: string;
  price: number;
  saleMode: string;
  status: string;
  verificationStatus: string;
  city: string;
  createdAt: string;
  categoryName: string;
  sellerEmail: string;
};

export default function AdminListingsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/admin/listings", { credentials: "include" })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.assign("/login?next=/admin/listings");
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
      <div className="rowTitle">All listings</div>
      <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>
        {rows.length} loaded (latest 200).
      </p>
      <table className="helpTable" style={{ width: "100%", marginTop: 12, fontSize: 13 }}>
        <thead>
          <tr>
            <th className="helpTh">Title</th>
            <th className="helpTh">Seller</th>
            <th className="helpTh">Mode</th>
            <th className="helpTh">Status</th>
            <th className="helpTh">City</th>
            <th className="helpTh">Price</th>
          </tr>
        </thead>
        <tbody className="muted">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="helpTd">
                <Link href={`/listing/${encodeURIComponent(r.slug)}`} className="accent" style={{ fontWeight: 800 }}>
                  {r.title}
                </Link>
                <div style={{ fontSize: 11, marginTop: 2 }}>{r.categoryName}</div>
              </td>
              <td className="helpTd">{r.sellerEmail}</td>
              <td className="helpTd">{r.saleMode}</td>
              <td className="helpTd">{r.status}</td>
              <td className="helpTd">{r.city}</td>
              <td className="helpTd">₹{r.price}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
