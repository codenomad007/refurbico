"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type MyListing = {
  id: string;
  slug: string;
  title: string;
  status: string;
  imageUrl: string | null;
  price: number;
  city: string;
  state: string;
  condition: string;
  verificationStatus: string;
  category: { id: string; name: string; slug: string; deliveryScope?: "local" | "nationwide" };
  createdAt: string;
};

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export default function MyListingsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<MyListing[] | undefined>(undefined);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/me/listings", { credentials: "include" })
      .then(async (r) => {
        if (r.status === 401) {
          router.replace("/login?next=/account/listings");
          return null;
        }
        const j = await r.json().catch(() => null);
        return j;
      })
      .then((j) => {
        if (!j) return;
        setRows((j.data ?? []) as MyListing[]);
      })
      .catch(() => setErr("Could not load your listings"));
  }, [router]);

  return (
    <div className="container" style={{ maxWidth: 980 }}>
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>My ads</h1>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Listings you posted. Phones and laptops can be delivered all over India; other categories are local-only for now.
        </p>

        <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn primary" href="/sell">
            Post an ad
          </Link>
          <Link className="btn" href="/account">
            ← Account home
          </Link>
        </div>

        {err ? <div style={{ marginTop: 14, color: "var(--accent)", fontSize: 14 }}>{err}</div> : null}

        {rows === undefined ? (
          <p className="muted" style={{ marginTop: 14 }}>
            Loading…
          </p>
        ) : rows.length === 0 ? (
          <div className="panel" style={{ marginTop: 14 }}>
            <div className="rowTitle">No listings yet</div>
            <div className="muted" style={{ marginTop: 6, lineHeight: 1.7 }}>
              Post your first ad to start receiving chats and bids.
            </div>
          </div>
        ) : (
          <div style={{ marginTop: 14, display: "grid", gap: 12 }}>
            {rows.map((x) => {
              const nationwide = x.category.deliveryScope === "nationwide";
              const reserved = x.status === "reserved";
              return (
                <article key={x.id} className="panel" style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div
                    style={{
                      width: 120,
                      height: 86,
                      borderRadius: 14,
                      background: "rgba(0,0,0,0.04)",
                      border: "1px solid var(--border)",
                      overflow: "hidden",
                      flex: "0 0 auto"
                    }}
                    aria-hidden="true"
                  >
                    {x.imageUrl ? (
                      <img src={x.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : null}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 900, lineHeight: 1.25 }}>{x.title}</div>
                    <div className="muted" style={{ marginTop: 4, fontSize: 13 }}>
                      {x.city} · {x.state} · {x.category.name}
                    </div>
                    <div className="listingMetaRow" style={{ marginTop: 8 }}>
                      <span className="badge dark">{x.condition.replaceAll("_", " ")}</span>
                      <span className="badge">{nationwide ? "All‑India delivery" : "Local only"}</span>
                      <span className="badge">{x.verificationStatus.replaceAll("_", " ")}</span>
                      <span className={`badge${reserved ? " accent" : ""}`}>{x.status}</span>
                    </div>
                    <div style={{ marginTop: 8 }} className="uuidHint">
                      Listing: {x.id}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <div className="listingPrice">
                      <span className="accent">{formatINR(x.price)}</span>
                    </div>
                    <Link className="btn primary" href={`/listing/${encodeURIComponent(x.slug)}`}>
                      View
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
