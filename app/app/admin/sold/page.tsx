"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Row = {
  id: string;
  slug: string;
  title: string;
  price: number;
  status: string;
  saleMode: string;
  updatedAt: string;
  sellerEmail: string;
};

export default function AdminSoldPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/admin/sold", { credentials: "include" })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.assign("/login?next=/admin/sold");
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
      <div className="rowTitle">Reserved / sold pipeline</div>
      <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>
        Listings with status <b>reserved</b> (accepted bid or deal in progress). {rows.length} shown.
      </p>
      <table className="helpTable" style={{ width: "100%", marginTop: 12, fontSize: 13 }}>
        <thead>
          <tr>
            <th className="helpTh">Listing</th>
            <th className="helpTh">Seller</th>
            <th className="helpTh">Mode</th>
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
              </td>
              <td className="helpTd">{r.sellerEmail}</td>
              <td className="helpTd">{r.saleMode}</td>
              <td className="helpTd">₹{r.price}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length ? <p className="muted" style={{ marginTop: 12 }}>No reserved listings yet.</p> : null}
    </div>
  );
}
