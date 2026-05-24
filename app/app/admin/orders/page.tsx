"use client";

export default function AdminOrdersPage() {
  return (
    <div className="panel" style={{ marginTop: 14 }}>
      <div className="rowTitle">Orders (Assured / assisted)</div>
      <p className="muted" style={{ marginTop: 8, lineHeight: 1.7, fontSize: 14 }}>
        Order pipeline API is not wired to this dashboard yet. Use <b>Listings</b>, <b>Bids</b>, and{" "}
        <b>Sold / reserved</b> for live data. Next: assured order timeline, inspection, payouts.
      </p>
    </div>
  );
}
