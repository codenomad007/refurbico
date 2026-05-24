"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Category = { id: string; name: string; slug: string; deliveryScope?: "local" | "nationwide" };

export function SellForm() {
  const router = useRouter();
  const [cats, setCats] = useState<Category[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [categorySlug, setCategorySlug] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [conditionGrade, setConditionGrade] = useState("good");
  const [price, setPrice] = useState("");
  const [negotiable, setNegotiable] = useState(true);
  const [city, setCity] = useState("Pune");
  const [state, setState] = useState("MH");
  const [pincode, setPincode] = useState("");
  const [saleMode, setSaleMode] = useState<"direct" | "assured">("direct");
  const [warrantyAvailable, setWarrantyAvailable] = useState(false);
  const [invoiceAvailable, setInvoiceAvailable] = useState(false);
  const [accessoriesIncluded, setAccessoriesIncluded] = useState("");
  const [defects, setDefects] = useState("");
  const selectedCat = cats.find((c) => c.slug === categorySlug);

  useEffect(() => {
    fetch("/api/v1/categories", { credentials: "include" })
      .then((r) => r.json())
      .then((j) => setCats(j?.data ?? []))
      .catch(() => setCats([]));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const res = await fetch("/api/v1/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        categorySlug,
        title,
        description,
        conditionGrade,
        price: Number(price),
        negotiable,
        city,
        state,
        pincode: pincode.trim() || undefined,
        saleMode,
        warrantyAvailable,
        invoiceAvailable,
        accessoriesIncluded,
        defects
      })
    });
    setBusy(false);
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent("/sell")}`);
      return;
    }
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr((j as { error?: string }).error ?? "Could not create listing");
      return;
    }
    const j = await res.json();
    const slug = j?.data?.slug as string;
    if (slug) router.push(`/listing/${encodeURIComponent(slug)}`);
  }

  return (
    <form className="panel" style={{ marginTop: 18 }} onSubmit={onSubmit}>
      <div className="rowTitle">Post an ad</div>
      <p className="muted" style={{ marginTop: 6, fontSize: 14, lineHeight: 1.6 }}>
        Your listing goes live as <b>Active</b> for this MVP. Refurbico Assured eligibility is reviewed separately.
      </p>

      <label className="filterLabel" htmlFor="category" style={{ marginTop: 14 }}>
        Category
      </label>
      <select
        id="category"
        className="filterSelect"
        required
        value={categorySlug}
        onChange={(e) => setCategorySlug(e.target.value)}
      >
        <option value="">Select…</option>
        {cats.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      {selectedCat ? (
        <div className="muted" style={{ marginTop: 8, fontSize: 13, lineHeight: 1.6 }}>
          Delivery:{" "}
          <span className="accent">
            {selectedCat.deliveryScope === "nationwide" ? "All India (courier supported)" : "Local only (no all‑India delivery)"}
          </span>
        </div>
      ) : null}

      <label className="filterLabel" htmlFor="title" style={{ marginTop: 12 }}>
        Title
      </label>
      <input id="title" className="filterInput" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={4} />

      <label className="filterLabel" htmlFor="desc" style={{ marginTop: 12 }}>
        Description
      </label>
      <textarea
        id="desc"
        className="filterInput"
        style={{ minHeight: 100, resize: "vertical" }}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        required
      />

      <div className="filterRow" style={{ marginTop: 12 }}>
        <div>
          <label className="filterLabel" htmlFor="condition">
            Condition
          </label>
          <select
            id="condition"
            className="filterSelect"
            value={conditionGrade}
            onChange={(e) => setConditionGrade(e.target.value)}
          >
            <option value="refurbished">Refurbished</option>
            <option value="open_box">Open box</option>
            <option value="like_new">Like new</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="parts">For parts</option>
          </select>
        </div>
        <div>
          <label className="filterLabel" htmlFor="price">
            Price (INR)
          </label>
          <input
            id="price"
            className="filterInput"
            type="number"
            min={1}
            step={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </div>
      </div>

      <label className="filterLabel" style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}>
        <input type="checkbox" checked={negotiable} onChange={(e) => setNegotiable(e.target.checked)} />
        Price is negotiable
      </label>

      <div className="filterRow" style={{ marginTop: 12 }}>
        <div>
          <label className="filterLabel" htmlFor="city">
            City
          </label>
          <input id="city" className="filterInput" value={city} onChange={(e) => setCity(e.target.value)} required />
        </div>
        <div>
          <label className="filterLabel" htmlFor="state">
            State
          </label>
          <input id="state" className="filterInput" value={state} onChange={(e) => setState(e.target.value)} required />
        </div>
      </div>

      <label className="filterLabel" htmlFor="pincode" style={{ marginTop: 12 }}>
        Pincode (optional)
      </label>
      <input id="pincode" className="filterInput" value={pincode} onChange={(e) => setPincode(e.target.value)} />

      <label className="filterLabel" htmlFor="saleMode" style={{ marginTop: 12 }}>
        Sale mode
      </label>
      <select id="saleMode" className="filterSelect" value={saleMode} onChange={(e) => setSaleMode(e.target.value as "direct" | "assured")}>
        <option value="direct">Direct only (peer sale, chat)</option>
        <option value="assured">Assured only (Refurbico path, bidding when eligible)</option>
      </select>

      <div style={{ marginTop: 12, display: "flex", gap: 16, flexWrap: "wrap" }}>
        <label className="muted" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={warrantyAvailable} onChange={(e) => setWarrantyAvailable(e.target.checked)} />
          Warranty available
        </label>
        <label className="muted" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={invoiceAvailable} onChange={(e) => setInvoiceAvailable(e.target.checked)} />
          Invoice/bill available
        </label>
      </div>

      <label className="filterLabel" htmlFor="acc" style={{ marginTop: 12 }}>
        Accessories included
      </label>
      <input id="acc" className="filterInput" value={accessoriesIncluded} onChange={(e) => setAccessoriesIncluded(e.target.value)} />

      <label className="filterLabel" htmlFor="def" style={{ marginTop: 12 }}>
        Defects / notes
      </label>
      <input id="def" className="filterInput" value={defects} onChange={(e) => setDefects(e.target.value)} />

      {err ? (
        <div style={{ marginTop: 12, color: "var(--accent)", fontSize: 14 }}>{err}</div>
      ) : null}

      <div style={{ marginTop: 16 }}>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? "Posting…" : "Post ad"}
        </button>
      </div>
    </form>
  );
}
