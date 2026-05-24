type BrowsePageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

import Link from "next/link";
import { Suspense } from "react";
import { listCategories } from "../../../server/api/categories";
import { listListings } from "../../../server/api/listings";
import { FiltersClient } from "./FiltersClient";

type Category = {
  id: string;
  name: string;
  slug: string;
  priorityRank: number;
  isComingSoon: boolean;
  deliveryScope?: "local" | "nationwide";
};
type Listing = {
  id: string;
  slug: string;
  title: string;
  status: string;
  imageUrl: string | null;
  price: number;
  city: string;
  state: string;
  condition: string;
  negotiable: boolean;
  saleMode: string;
  verificationStatus: string;
  category: { id: string; name: string; slug: string; deliveryScope?: "local" | "nationwide" };
  seller: {
    id: string;
    sellerType: "individual" | "pro";
    verificationStatus: "unverified" | "pending" | "verified" | "rejected";
    ratingAvg: number;
    ratingCount: number;
    name: string | null;
  };
};

function asString(v: string | string[] | undefined) {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    amount
  );
}

/** Seller ratings are stored as 0–500 (hundredths of a star). */
function sellerStarsLabel(ratingAvg: number) {
  const v = Math.min(5, Math.max(0, ratingAvg / 100));
  return v.toFixed(1);
}

function normalizeSaleTab(v: string | undefined): "" | "direct" | "assured" {
  if (v === "direct" || v === "assured") return v;
  return "";
}

function buildBrowseHref(sp: Record<string, string | string[] | undefined>, saleOverride: "" | "direct" | "assured") {
  const p = new URLSearchParams();
  const keys = ["q", "category", "city", "sellerType", "verified", "assured", "condition", "sort"] as const;
  for (const k of keys) {
    const v = asString(sp[k]);
    if (v) p.set(k, v);
  }
  if (saleOverride) p.set("sale", saleOverride);
  const qs = p.toString();
  return qs ? `/browse?${qs}` : "/browse";
}

export default async function BrowsePage({ searchParams }: BrowsePageProps) {
  const sp = (await searchParams) ?? {};
  const q = asString(sp.q) ?? "";
  const category = asString(sp.category) ?? "";
  const city = asString(sp.city) ?? "";
  const sellerType = asString(sp.sellerType) ?? "";
  const verified = asString(sp.verified) ?? "";
  const assured = asString(sp.assured) ?? "";
  const condition = asString(sp.condition) ?? "";
  const sort = asString(sp.sort) ?? "new";
  const saleTab = normalizeSaleTab(asString(sp.sale));

  const catsRaw = await listCategories();
  const cats: Category[] = (catsRaw ?? []) as Category[];

  const listApi = await listListings({
    q: q || undefined,
    category: category || undefined,
    city: city || undefined,
    sellerType: (sellerType as "individual" | "pro") || undefined,
    verified: (verified as "1" | "0") || undefined,
    assured: (assured as "1" | "0") || undefined,
    condition: condition || undefined,
    sort: (sort as "new" | "price_asc" | "price_desc") || undefined,
    sale: saleTab || undefined
  });
  const listings: Listing[] = (listApi?.data ?? []) as Listing[];

  return (
    <div className="container">
      <section className="hero" style={{ marginTop: 10 }}>
        <h1 style={{ marginTop: 0 }}>
          Browse, compare, and buy with <span className="accent">trust</span>
        </h1>
        <p className="muted" style={{ lineHeight: 1.7, maxWidth: 920 }}>
          Phones, Laptops, TVs, and Bikes/Scooters (MVP). Assured is currently serviceable in{" "}
          <span className="accent">Pune</span> + <span className="accent">Mumbai</span>.
        </p>

        <nav className="browsePathTabs" aria-label="Listing type">
          <Link
            className={`browsePathTab${saleTab === "" ? " browsePathTabActive" : ""}`}
            href={buildBrowseHref(sp, "")}
            aria-current={saleTab === "" ? "page" : undefined}
          >
            All
          </Link>
          <Link
            className={`browsePathTab${saleTab === "direct" ? " browsePathTabActive" : ""}`}
            href={buildBrowseHref(sp, "direct")}
            aria-current={saleTab === "direct" ? "page" : undefined}
          >
            Direct-owned
          </Link>
          <Link
            className={`browsePathTab${saleTab === "assured" ? " browsePathTabActive" : ""}`}
            href={buildBrowseHref(sp, "assured")}
            aria-current={saleTab === "assured" ? "page" : undefined}
          >
            Assured
          </Link>
        </nav>

        <div className="browseLayout">
          <Suspense
            fallback={
              <aside className="card filterCard" style={{ padding: 14 }}>
                <div className="muted" style={{ fontSize: 13 }}>
                  Loading filters…
                </div>
              </aside>
            }
          >
            <FiltersClient
              categories={cats.map((c) => ({ id: c.id ?? c.slug, name: c.name, slug: c.slug }))}
              initial={{
                q,
                category,
                city,
                sellerType,
                verified,
                assured,
                condition,
                sort
              }}
            />
          </Suspense>

          <div className="browseResults">
            <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>
              Showing <b>{listings.length}</b> listings
            </div>

            <div className="listingGrid2" aria-label="Listing results">
              {listings.map((x) => {
                const isReserved = x.status === "reserved";
                const slugPath = `/listing/${encodeURIComponent(x.slug)}`;
                const assuredChat =
                  x.saleMode === "assured" && x.verificationStatus === "assured_eligible"
                    ? `${slugPath}?action=chat&channel=assured`
                    : `${slugPath}?action=chat&channel=direct`;
                const showBid = !isReserved && x.saleMode !== "direct";

                return (
                  <article key={x.id} className={`listingCard2${isReserved ? " reserved" : ""}`}>
                    <Link href={slugPath} className="listingCard2Main">
                      <div className="listingMedia2">
                        {x.imageUrl ? (
                          <img className="listingMediaImg" src={x.imageUrl} alt="" loading="lazy" />
                        ) : (
                          <div
                            style={{
                              width: "100%",
                              height: "100%",
                              minHeight: 48,
                              display: "grid",
                              placeItems: "center",
                              fontSize: 11,
                              color: "var(--muted-2)",
                              fontWeight: 700,
                              background: "linear-gradient(180deg, #fafafa, #f0f0f0)"
                            }}
                          >
                            No photo
                          </div>
                        )}
                      </div>
                      <div className="listingBody2">
                        <div className="listingCardBrand">{x.category.name}</div>
                        <h3 className="listingTitle2">
                          <span>{x.title}</span>
                        </h3>
                        <div className="listingPriceRowDense">
                          <span className="listingPriceStrong">{formatINR(x.price)}</span>
                          {x.negotiable ? <span className="listingOfferTag">Offer</span> : null}
                        </div>
                        <div className="listingTrustDense">
                          {x.saleMode === "assured" && x.verificationStatus === "assured_eligible" ? (
                            <span className="listingTrustBadge">Assured</span>
                          ) : (
                            <span className="listingTrustBadge listingTrustBadgeMuted">Direct</span>
                          )}
                          {x.seller.verificationStatus === "verified" ? (
                            <span className="listingTrustBadge listingTrustBadgeMuted" style={{ marginLeft: 4 }}>
                              Verified
                            </span>
                          ) : null}
                        </div>
                        <div className="listingCondDense">
                          {x.condition.replaceAll("_", " ")} · {x.city}
                        </div>
                        <div className="listingRatingDense">
                          {x.seller.ratingCount > 0 ? (
                            <>
                              <span className="ratingPillFk" aria-label={`Seller rating ${sellerStarsLabel(x.seller.ratingAvg)} out of 5`}>
                                {sellerStarsLabel(x.seller.ratingAvg)} ★
                              </span>
                              <span className="ratingCtFk">({x.seller.ratingCount})</span>
                            </>
                          ) : (
                            <span className="muted" style={{ fontSize: 11 }}>
                              New seller
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                    {!isReserved ? (
                      <div className="listingCard2Foot">
                        <Link className="listingFootBtn primary" href={slugPath}>
                          View
                        </Link>
                        <Link className="listingFootBtn" href={assuredChat}>
                          Chat
                        </Link>
                        {showBid ? (
                          <Link className="listingFootBtn" href={`${slugPath}?action=bid`}>
                            Bid
                          </Link>
                        ) : null}
                      </div>
                    ) : (
                      <div className="listingCard2Foot">
                        <span className="listingFootBtn" style={{ opacity: 0.55, cursor: "not-allowed" }} title="Reserved">
                          Reserved
                        </span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {!listings.length ? (
              <div className="muted" style={{ fontSize: 13, marginTop: 14 }}>
                No listings yet. Next step: seed a few sample listings and make filters interactive.
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

