import Link from "next/link";
import type { HomeListingCard } from "./HomeListing";
import { formatINR, type MockCategory } from "./HomeMocks";

function sellerStarsLabel(ratingAvg: number) {
  const v = Math.min(5, Math.max(0, ratingAvg / 100));
  return v.toFixed(1);
}

export function CategoryStrip({ categories }: { categories: MockCategory[] }) {
  return (
    <section className="homeStrip">
      <div className="stripScroller" aria-label="Top categories">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={c.comingSoon ? `/browse?category=${c.slug}&soon=1` : `/browse?category=${c.slug}`}
            className={`catPill${c.comingSoon ? " soon" : ""}`}
          >
            <span className="catEmoji" aria-hidden="true">
              {c.emoji}
            </span>
            <span className="catName">{c.name}</span>
            {c.comingSoon ? <span className="catSoon">Soon</span> : null}
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ListingRow({
  title,
  subtitle,
  items
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  items: HomeListingCard[];
}) {
  return (
    <section className="homeRow">
      <div className="rowHead">
        <div>
          <div className="rowTitle">{title}</div>
          {subtitle ? <div className="rowSubtitle">{subtitle}</div> : null}
        </div>
        <Link className="rowCta" href="/browse">
          View all
        </Link>
      </div>

      <div className="rowScroller" aria-label="Listings">
        {items.map((ad) => (
          <Link key={ad.id} href={`/listing/${encodeURIComponent(ad.slug)}`} className="listingCard" style={{ display: "block" }}>
            <div className="listingMedia" aria-hidden="true">
              {ad.imageUrl ? (
                <img className="listingMediaImg" src={ad.imageUrl} alt="" loading="lazy" />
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
            <div className="listingBody">
              {ad.categoryName ? <div className="listingCardBrand">{ad.categoryName}</div> : null}
              <div className="listingTitle2">
                <span>{ad.title}</span>
              </div>
              <div className="listingPriceRowDense">
                <span className="listingPriceStrong">{formatINR(ad.price)}</span>
              </div>
              <div className="listingTrustDense">
                {ad.assuredEligible ? (
                  <span className="listingTrustBadge">Assured</span>
                ) : (
                  <span className="listingTrustBadge listingTrustBadgeMuted">Direct</span>
                )}
                {ad.sellerVerified ? (
                  <span className="listingTrustBadge listingTrustBadgeMuted" style={{ marginLeft: 4 }}>
                    Verified
                  </span>
                ) : null}
              </div>
              <div className="listingCondDense">
                {ad.condition.replaceAll("_", " ")} · {ad.city}
              </div>
              <div className="listingRatingDense">
                {(ad.sellerRatingCount ?? 0) > 0 && ad.sellerRatingAvg != null ? (
                  <>
                    <span className="ratingPillFk" aria-label={`Seller rating ${sellerStarsLabel(ad.sellerRatingAvg)} out of 5`}>
                      {sellerStarsLabel(ad.sellerRatingAvg)} ★
                    </span>
                    <span className="ratingCtFk">({ad.sellerRatingCount})</span>
                  </>
                ) : (
                  <span className="muted" style={{ fontSize: 11 }}>
                    New seller
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

