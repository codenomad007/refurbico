type HomePageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function asString(v: string | string[] | undefined) {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

import { listListings } from "../../server/api/listings";
import { CategoryStrip, ListingRow } from "./components/HomeSections";
import type { HomeListingCard } from "./components/HomeListing";
import { topCategories } from "./components/HomeMocks";

export default async function HomePage({ searchParams }: HomePageProps) {
  const sp = (await searchParams) ?? {};
  const city = asString(sp.city) ?? "Pune";

  const listApi = await listListings({ city });

  const rows = (listApi?.data ?? []) as Array<{
    id: string;
    slug: string;
    title: string;
    price: number;
    city: string;
    state: string;
    condition: string;
    verificationStatus: string;
    imageUrl: string | null;
    category: { name: string };
    seller: {
      sellerType: "individual" | "pro";
      verificationStatus: "unverified" | "pending" | "verified" | "rejected";
      ratingAvg: number;
      ratingCount: number;
    };
  }>;

  const all: HomeListingCard[] = rows.map((x) => ({
    id: x.id,
    slug: x.slug,
    title: x.title,
    price: x.price,
    city: x.city,
    state: x.state,
    condition: x.condition,
    sellerType: x.seller.sellerType,
    sellerVerified: x.seller.verificationStatus === "verified",
    assuredEligible: x.verificationStatus === "assured_eligible",
    imageUrl: x.imageUrl,
    categoryName: x.category.name,
    sellerRatingAvg: x.seller.ratingAvg,
    sellerRatingCount: x.seller.ratingCount
  }));

  const assured = all.filter((x) => x.assuredEligible);
  const direct = all.filter((x) => !x.assuredEligible);

  return (
    <div className="container">
      <section className="hero">
        <div className="heroLead">
          <div>
            <h1 style={{ marginTop: 0 }}>
              Refurbico is built for <span className="accent">trust</span> in used goods
            </h1>
            <p className="muted" style={{ lineHeight: 1.7, maxWidth: 920, marginTop: 0 }}>
              Two ways to transact: Direct buyer/seller chat or Refurbico Assured with inspection,
              payment protection, and delivery (Pune + Mumbai MVP).
            </p>

            <div className="searchBar" role="search" aria-label="Search listings">
              <div className="searchIcon" aria-hidden="true">
                🔎
              </div>
              <input
                className="searchInput"
                placeholder="Search phones, laptops, TVs, bikes…"
                aria-label="Search"
                readOnly
              />
              <a className="searchBtn" href="/browse">
                Browse
              </a>
            </div>
          </div>

          <div className="card">
            <div className="cardTitle">
              Assured in <span className="accent">Pune</span> + <span className="accent">Mumbai</span>
            </div>
            <div className="muted" style={{ lineHeight: 1.7, fontSize: 14 }}>
              Inspection report + secure payment + delivery. Assured availability depends on city and
              condition checks by Refurbico.
            </div>
            <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <span className="badge accent">Assured</span>
              <span className="badge">Direct deal</span>
              <span className="badge">Pro seller</span>
              <span className="badge accent">Verified seller</span>
            </div>
          </div>
        </div>

        <CategoryStrip categories={topCategories} />
      </section>

      <ListingRow
        title={
          <>
            Near you in <span className="accent">{city}</span>
          </>
        }
        subtitle={
          <>
            Live listings from the database for <span className="accent">{city}</span>. Change city via{" "}
            <span className="accent">?city=Mumbai</span>.
          </>
        }
        items={all}
      />

      <ListingRow
        title={
          <>
            Refurbico Assured picks <span className="accent">(Pune + Mumbai)</span>
          </>
        }
        subtitle={<>Inspection + payment protection + delivery.</>}
        items={assured.length ? assured : all.slice(0, 4)}
      />

      <ListingRow
        title={
          <>
            Direct Deal <span className="accent">top picks</span>
          </>
        }
        subtitle={<>Chat-first, negotiate, and close independently.</>}
        items={direct.length ? direct : all.slice(0, 4)}
      />

      <footer className="footer">
        <div>
          Assured inspections serviceable: <span className="accent">Pune</span> +{" "}
          <span className="accent">Mumbai</span> (MVP)
        </div>
      </footer>
    </div>
  );
}

