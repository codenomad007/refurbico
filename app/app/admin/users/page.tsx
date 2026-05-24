"use client";

import { useEffect, useState } from "react";

type Row = {
  id: string;
  email: string;
  role: string;
  sellerType: string;
  sellerVerificationStatus: string;
  createdAt: string;
  name: string | null;
};

export default function AdminUsersPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/admin/users", { credentials: "include" })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.assign("/login?next=/admin/users");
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
      <div className="rowTitle">Users</div>
      <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>
        {rows.length} loaded (latest 200).
      </p>
      <table className="helpTable" style={{ width: "100%", marginTop: 12, fontSize: 13 }}>
        <thead>
          <tr>
            <th className="helpTh">Email</th>
            <th className="helpTh">Name</th>
            <th className="helpTh">Role</th>
            <th className="helpTh">Seller</th>
            <th className="helpTh">Verification</th>
          </tr>
        </thead>
        <tbody className="muted">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="helpTd">{r.email}</td>
              <td className="helpTd">{r.name ?? "—"}</td>
              <td className="helpTd">{r.role}</td>
              <td className="helpTd">{r.sellerType}</td>
              <td className="helpTd">{r.sellerVerificationStatus}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
