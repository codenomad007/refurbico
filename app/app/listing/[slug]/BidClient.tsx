/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";

type BidRow = {
  id: string;
  type: "bid" | "offer";
  amount: number;
  status: "placed" | "accepted" | "rejected" | "withdrawn";
  note: string;
  createdAt: string;
};

type Me = { id: string; email: string };

function formatBidDeadline(iso: string | null | undefined) {
  if (!iso) return null;
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(d);
}

export function BidClient({
  listingSlug,
  bidEndsAt: bidEndsAtProp,
  biddingAvailable: biddingAvailableProp
}: {
  listingSlug: string;
  bidEndsAt: string | null;
  biddingAvailable: boolean;
}) {
  const pathname = usePathname();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [sellerId, setSellerId] = useState<string | null>(null);
  const [bids, setBids] = useState<BidRow[]>([]);
  const [bidEndsAt, setBidEndsAt] = useState<string | null>(bidEndsAtProp);
  const [biddingAvailable, setBiddingAvailable] = useState(biddingAvailableProp);
  const [amount, setAmount] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [_pending, startTransition] = useTransition();

  const header = useMemo(
    () => ({ "Content-Type": "application/json" } as const),
    []
  );

  const nextUrl = pathname ? `${pathname}?action=bid` : "/?action=bid";
  const isSeller = Boolean(me && sellerId && me.id === sellerId);

  const deadlineLabel = formatBidDeadline(bidEndsAt);
  const biddingClosed =
    Boolean(bidEndsAt && biddingAvailable && new Date(bidEndsAt).getTime() < Date.now());

  useEffect(() => {
    setBidEndsAt(bidEndsAtProp);
    setBiddingAvailable(biddingAvailableProp);
  }, [bidEndsAtProp, biddingAvailableProp]);

  useEffect(() => {
    fetch("/api/v1/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setMe(j?.data ?? null))
      .catch(() => setMe(null));
  }, []);

  useEffect(() => {
    fetch(`/api/v1/listings/${encodeURIComponent(listingSlug)}`, { cache: "no-store", credentials: "include" })
      .then((r) => r.json())
      .then((j) => setSellerId(j?.data?.seller?.id ?? null))
      .catch(() => setSellerId(null));
  }, [listingSlug]);

  async function load() {
    const res = await fetch(`/api/v1/listings/${encodeURIComponent(listingSlug)}/offers`, {
      cache: "no-store",
      credentials: "include"
    });
    const json = await res.json();
    setBids((json?.data ?? []) as BidRow[]);
    const m = json?.meta as { bidEndsAt?: string | null; biddingAvailable?: boolean } | undefined;
    if (m && typeof m.biddingAvailable === "boolean") setBiddingAvailable(m.biddingAvailable);
    if (m && "bidEndsAt" in m) setBidEndsAt(m.bidEndsAt ?? null);
  }

  async function place() {
    const amt = Math.floor(Number(amount));
    if (!Number.isFinite(amt) || amt <= 0) return;
    const res = await fetch(`/api/v1/listings/${encodeURIComponent(listingSlug)}/offers`, {
      method: "POST",
      headers: header,
      credentials: "include",
      body: JSON.stringify({ amount: amt, note })
    });
    if (res.status === 401) return;
    setAmount("");
    setNote("");
    await load();
  }

  async function decide(id: string, decision: "accept" | "reject") {
    await fetch(`/api/v1/offers/${encodeURIComponent(id)}/decision`, {
      method: "POST",
      headers: header,
      credentials: "include",
      body: JSON.stringify({ decision })
    });
    await load();
  }

  useEffect(() => {
    load().catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingSlug]);

  if (me === undefined) {
    return (
      <div className="panel" style={{ marginTop: 14 }}>
        <div className="muted">Loading…</div>
      </div>
    );
  }

  if (!biddingAvailable) {
    return (
      <div className="panel" style={{ marginTop: 14 }}>
        <div className="rowTitle">Bidding</div>
        <p className="muted" style={{ marginTop: 8, lineHeight: 1.7 }}>
          This listing is <b>direct-only</b>. Agree a price in chat with the seller — auctions are only for{" "}
          <b>Assured</b> listings.
        </p>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="panel" style={{ marginTop: 14 }}>
        <div className="rowTitle">Sign in to bid</div>
        <p className="muted" style={{ marginTop: 8, lineHeight: 1.7 }}>
          Place bids with your account. When the bidding window ends, the listing is intended to go to the{" "}
          <b>highest bidder</b> (seller can still confirm or reject before completion).
        </p>
        {deadlineLabel ? (
          <p className="muted" style={{ marginTop: 8, fontSize: 13, lineHeight: 1.65 }}>
            Bidding closes: <span className="accent">{deadlineLabel}</span>
          </p>
        ) : null}
        <Link className="btn primary" href={`/login?next=${encodeURIComponent(nextUrl)}`} style={{ marginTop: 12, display: "inline-block" }}>
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="panel" style={{ marginTop: 14 }}>
      <div className="rowTitle">Bid</div>
      <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>
        Signed in as <span className="accent">{me.email}</span>
        {isSeller ? (
          <>
            {" "}
            · <span className="accent">You are the seller</span> (accept or reject bids below)
          </>
        ) : null}
      </div>

      {deadlineLabel ? (
        <div className="panel" style={{ marginTop: 12, borderColor: "rgba(255, 45, 45, 0.28)" }}>
          <div style={{ fontWeight: 900, fontSize: 14 }}>Bidding closes</div>
          <div className="accent" style={{ marginTop: 6, fontSize: 15, fontWeight: 900 }}>
            {deadlineLabel}
          </div>
          <p className="muted" style={{ marginTop: 8, fontSize: 13, lineHeight: 1.65, marginBottom: 0 }}>
            After this time, new bids are blocked. The item is meant to be sold to the <b>highest bidder</b> at the
            close; the seller may still accept that bid from the list below.
          </p>
        </div>
      ) : (
        <p className="muted" style={{ marginTop: 10, fontSize: 13, lineHeight: 1.65 }}>
          A bidding close time will appear here when the listing has an auction window set.
        </p>
      )}

      <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
        <input
          className="filterInput"
          value={amount}
          placeholder="Your bid (INR)"
          disabled={biddingClosed}
          onChange={(e) => setAmount(e.target.value)}
        />
        <input
          className="filterInput"
          value={note}
          placeholder="Optional note (e.g. can pickup today)"
          disabled={biddingClosed}
          onChange={(e) => setNote(e.target.value)}
        />
        {biddingClosed ? (
          <div className="muted" style={{ fontSize: 13, color: "var(--accent)" }}>
            Bidding has closed for this listing.
          </div>
        ) : null}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn primary"
            disabled={isSeller || biddingClosed}
            title={isSeller ? "You cannot bid on your own listing" : undefined}
            onClick={() => startTransition(() => void place())}
          >
            Place bid
          </button>
          <button type="button" className="btn" onClick={() => startTransition(() => void load())}>
            Refresh
          </button>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <div className="filterTitle">Bids on this listing</div>
        <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
          {bids.map((o) => (
            <div key={o.id} className="card" style={{ padding: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div style={{ fontWeight: 900 }}>
                  Bid · <span className="accent">₹{o.amount}</span>
                </div>
                <span className={`badge ${o.status === "accepted" ? "accent" : ""}`}>{o.status}</span>
              </div>
              {o.note ? <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>{o.note}</div> : null}
              {o.status === "placed" && isSeller ? (
                <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => startTransition(() => void decide(o.id, "accept"))}
                  >
                    Accept
                  </button>
                  <button type="button" className="btn" onClick={() => startTransition(() => void decide(o.id, "reject"))}>
                    Reject
                  </button>
                </div>
              ) : null}
            </div>
          ))}
          {!bids.length ? <div className="muted">No bids yet. Place the first bid.</div> : null}
        </div>
      </div>
    </div>
  );
}
