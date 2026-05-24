/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import { useMemo, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type BrowseFilters = {
  q: string;
  category: string;
  city: string;
  sellerType: string;
  verified: string;
  assured: string;
  condition: string;
  sort: string;
};

export type Category = { id: string; name: string; slug: string };

function setOrDelete(sp: URLSearchParams, key: string, value: string) {
  const v = value.trim();
  if (!v) sp.delete(key);
  else sp.set(key, v);
}

export function FiltersClient({
  categories,
  initial
}: {
  categories: Category[];
  initial: BrowseFilters;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [_isPending, startTransition] = useTransition();

  const current = useMemo(() => {
    // keep server defaults, but also allow back/forward navigation without a full refresh
    const sp = new URLSearchParams(searchParams?.toString());
    const get = (k: keyof BrowseFilters) => sp.get(k) ?? initial[k];
    return {
      q: get("q"),
      category: get("category"),
      city: get("city"),
      sellerType: get("sellerType"),
      verified: get("verified"),
      assured: get("assured"),
      condition: get("condition"),
      sort: get("sort")
    } satisfies BrowseFilters;
  }, [searchParams, initial]);

  function update(next: Partial<BrowseFilters>) {
    const sp = new URLSearchParams(searchParams?.toString());
    for (const [k, v] of Object.entries(next)) {
      setOrDelete(sp, k, String(v));
    }
    startTransition(() => {
      router.push(`${pathname}?${sp.toString()}`);
    });
  }

  return (
    <aside className="card filterCard" style={{ padding: 14 }}>
      <div className="filterGroup">
        <div className="filterTitle">Search</div>
        <label className="filterLabel" htmlFor="q">
          Keyword
        </label>
        <input
          id="q"
          className="filterInput"
          value={current.q}
          placeholder="Try: iPhone, Dell, Activa…"
          onChange={(e) => update({ q: e.target.value })}
        />
      </div>

      <div className="filterGroup">
        <div className="filterTitle">Category</div>
        <select
          className="filterSelect"
          value={current.category}
          onChange={(e) => update({ category: e.target.value })}
        >
          <option value="">All</option>
          {categories.map((c) => (
            <option key={c.id ?? c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="filterGroup">
        <div className="filterTitle">City</div>
        <select className="filterSelect" value={current.city} onChange={(e) => update({ city: e.target.value })}>
          <option value="">All</option>
          <option value="Pune">Pune</option>
          <option value="Mumbai">Mumbai</option>
        </select>
      </div>

      <div className="filterGroup">
        <div className="filterTitle">Seller</div>
        <div className="filterRow">
          <select
            className="filterSelect"
            value={current.sellerType}
            onChange={(e) => update({ sellerType: e.target.value })}
          >
            <option value="">All</option>
            <option value="individual">Individual</option>
            <option value="pro">Pro</option>
          </select>
          <select className="filterSelect" value={current.verified} onChange={(e) => update({ verified: e.target.value })}>
            <option value="">Any verification</option>
            <option value="1">Verified</option>
            <option value="0">Unverified</option>
          </select>
        </div>
      </div>

        <div className="filterGroup">
        <div className="filterTitle">Assured eligibility</div>
        <select className="filterSelect" value={current.assured} onChange={(e) => update({ assured: e.target.value })}>
          <option value="">Any</option>
          <option value="1">Assured eligible</option>
          <option value="0">Direct deal only</option>
        </select>
      </div>

      <div className="filterGroup">
        <div className="filterTitle">Condition</div>
        <select className="filterSelect" value={current.condition} onChange={(e) => update({ condition: e.target.value })}>
          <option value="">All</option>
          <option value="refurbished">Refurbished</option>
          <option value="open_box">Open box</option>
          <option value="like_new">Like new</option>
          <option value="good">Good</option>
          <option value="fair">Fair</option>
          <option value="parts">For parts</option>
        </select>
      </div>

      <div className="filterGroup">
        <div className="filterTitle">Sort</div>
        <select className="filterSelect" value={current.sort} onChange={(e) => update({ sort: e.target.value })}>
          <option value="new">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <a className="btn" href="/browse">
          Reset
        </a>
      </div>
    </aside>
  );
}

