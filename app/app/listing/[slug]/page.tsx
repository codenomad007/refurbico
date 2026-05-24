type ListingPageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

import Link from "next/link";
import {
  conditionGradeDescription,
  conditionGradeTier,
  conditionGradeTierLabel,
  conditionGradeTitle
} from "../../lib/conditionGrade";
import { getListingBySlug, listRelatedListings } from "../../../../server/api/listing";
import { BidClient } from "./BidClient";
import { ChatClient } from "./ChatClient";
import { ListingDetailTabs } from "./ListingDetailTabs";
import { ListingGallery } from "./ListingGallery";

export default async function ListingPage({ params, searchParams }: ListingPageProps) {
  const { slug } = await params;
  const sp = (await searchParams) ?? {};
  const action = (Array.isArray(sp.action) ? sp.action[0] : sp.action) ?? "";
  const channelParam = (Array.isArray(sp.channel) ? sp.channel[0] : sp.channel) ?? "";
  const initialChatChannel = channelParam === "assured" ? "assured" : "direct";

  const listingRes = await getListingBySlug({ slug });
  const listing = ("error" in listingRes ? undefined : listingRes.data) as
    | {
        id: string;
        title: string;
        price: number;
        city: string;
        state: string;
        condition: string;
        negotiable: boolean;
        status: string;
        verificationStatus: string;
        description: string;
        saleMode: string;
        bidEndsAt: Date | string | null;
        createdAt: Date | string;
        updatedAt: Date | string;
        imageUrl: string | null;
        images: string[];
        category: { id: string; name: string; slug: string; deliveryScope?: "local" | "nationwide" };
        seller: {
          id: string;
          name: string | null;
          sellerType: "individual" | "pro";
          verificationStatus: string;
          ratingAvg: number;
          ratingCount: number;
        };
      }
    | undefined;

  const related = listing
    ? await listRelatedListings({
        excludeListingId: listing.id,
        categorySlug: listing.category.slug,
        limit: 6
      })
    : [];

  const bidsEnabled = !!listing && listing.saleMode !== "direct";
  const bidEndsAtIso =
    listing?.bidEndsAt == null
      ? null
      : typeof listing.bidEndsAt === "string"
        ? listing.bidEndsAt
        : listing.bidEndsAt.toISOString();

  function formatINR(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
  }

  const assuredChatEligible =
    !!listing && listing.saleMode === "assured" && listing.verificationStatus === "assured_eligible";

  function formatListingDate(value: Date | string) {
    const d = typeof value === "string" ? new Date(value) : value;
    if (!Number.isFinite(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(d);
  }

  function formatBidClose(iso: string | null) {
    if (!iso) return null;
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return null;
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(d);
  }

  const createdAtLabel = listing ? formatListingDate(listing.createdAt) : "";
  const updatedAtLabel = listing ? formatListingDate(listing.updatedAt) : "";
  const bidCloseLabel = bidsEnabled ? formatBidClose(bidEndsAtIso) : null;

  const biddingClosed =
    Boolean(
      bidsEnabled &&
        bidEndsAtIso &&
        Number.isFinite(new Date(bidEndsAtIso).getTime()) &&
        new Date(bidEndsAtIso).getTime() < Date.now()
    );

  function saleModeLabel(mode: string) {
    if (mode === "direct") return "Direct deal";
    if (mode === "assured") return "Refurbico Assured";
    return mode;
  }

  const conditionTier = listing ? conditionGradeTier(listing.condition) : "parts";
  const conditionTitle = listing ? conditionGradeTitle(listing.condition) : "";
  const conditionBlurb = listing ? conditionGradeDescription(listing.condition) : "";
  const conditionTierCaption = conditionGradeTierLabel(conditionTier);

  const galleryImages =
    listing && listing.images?.length ? listing.images : listing?.imageUrl ? [listing.imageUrl] : [];

  return (
    <div className="container">
      <section className="listingDetailPage">
        {!listing ? (
          <div className="hero" style={{ marginTop: 10 }}>
            <h1 style={{ marginTop: 0 }}>Listing</h1>
            <p className="muted" style={{ lineHeight: 1.7 }}>
              Couldn’t load listing details yet. Make sure the server is running and the DB is seeded.
            </p>
          </div>
        ) : (
          <>
            <nav className="listingBreadcrumb muted" aria-label="Breadcrumb">
              <Link href="/browse">Browse</Link>
              <span aria-hidden="true"> · </span>
              <Link href={`/browse?category=${encodeURIComponent(listing.category.slug)}`}>{listing.category.name}</Link>
            </nav>

            <h1 className="listingDetailTitle">{listing.title}</h1>
            <p className="listingDetailSubtitle muted">
              {listing.city}, {listing.state} · {listing.category.name} ·{" "}
              <span className="badge salePath">{saleModeLabel(listing.saleMode)}</span>
              {listing.status === "reserved" ? (
                <>
                  {" "}
                  <span className="badge accent">Reserved</span>
                </>
              ) : null}
            </p>

            <div className="listingDetailShell">
              <div className="listingDetailMain">
                <ListingGallery images={galleryImages} title={listing.title} />

                <ListingDetailTabs
                  aboutPanel={
                    listing.description ? (
                      <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{listing.description}</p>
                    ) : (
                      <p className="muted" style={{ margin: 0 }}>
                        The seller has not added a long description yet. Open <b>Chat</b> from the sidebar to ask
                        questions before you buy.
                      </p>
                    )
                  }
                  detailsPanel={
                    <>
                      <div className="conditionBlock">
                        <div className="conditionPill" aria-label="Condition grade">
                          {conditionTitle}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="conditionBlockTier">{conditionTierCaption}</div>
                          <div className="conditionBlockTitle">Condition</div>
                          <p className="conditionBlockText">{conditionBlurb}</p>
                        </div>
                      </div>
                      <dl className="listingDl">
                        <dt>Category</dt>
                        <dd>{listing.category.name}</dd>
                        <dt>Location</dt>
                        <dd>
                          {listing.city}, {listing.state}
                        </dd>
                        <dt>Delivery scope</dt>
                        <dd>
                          {listing.category.deliveryScope === "nationwide"
                            ? "Nationwide shipping may be possible for this category (confirm with the seller)."
                            : "Often local pickup or local courier — confirm with the seller."}
                        </dd>
                        <dt>Price</dt>
                        <dd>
                          {listing.negotiable ? "Negotiable — final price agreed in chat." : "Fixed price as listed."}
                        </dd>
                        <dt>Listed</dt>
                        <dd>{createdAtLabel}</dd>
                        <dt>Last updated</dt>
                        <dd>{updatedAtLabel}</dd>
                        {bidCloseLabel ? (
                          <>
                            <dt>Bidding closes</dt>
                            <dd>
                              <span className="accent" style={{ fontWeight: 800 }}>
                                {bidCloseLabel}
                              </span>
                            </dd>
                          </>
                        ) : null}
                      </dl>
                    </>
                  }
                  buyingPanel={
                    listing.saleMode === "direct" ? (
                      <div>
                        <p style={{ marginTop: 0 }}>
                          <b>Direct deal</b> means you and the seller arrange inspection, payment, and pickup
                          yourselves. Refurbico provides discovery and chat — not in-loop payment protection on this
                          path.
                        </p>
                        <ul className="listingAsideList">
                          <li>Use chat to confirm defects, accessories, warranty, and pickup location.</li>
                          <li>Meet safely; verify the item before you pay.</li>
                          <li>
                            Prefer inspection + protected checkout? Browse{" "}
                            <Link href="/browse?sale=assured" className="accent" style={{ fontWeight: 800 }}>
                              Assured listings
                            </Link>{" "}
                            where available.
                          </li>
                        </ul>
                        <p className="muted" style={{ marginBottom: 0, fontSize: 13 }}>
                          <Link href="/help" className="accent" style={{ fontWeight: 800 }}>
                            Direct vs Assured
                          </Link>{" "}
                          ·{" "}
                          <Link href="/terms" className="accent" style={{ fontWeight: 800 }}>
                            Terms
                          </Link>
                        </p>
                      </div>
                    ) : assuredChatEligible ? (
                      <div>
                        <p style={{ marginTop: 0 }}>
                          <b>Refurbico Assured</b> adds a coordinated thread with Refurbico Help, inspection, and
                          safer checkout where the program is live for this listing and city.
                        </p>
                        <ul className="listingAsideList">
                          <li>Use <b>Assured chat</b> for pickup timing, inspection updates, and disputes.</li>
                          <li>Bidding may apply until the published closing time.</li>
                          <li>Program availability depends on city and listing eligibility.</li>
                        </ul>
                        <p className="muted" style={{ marginBottom: 0, fontSize: 13 }}>
                          <Link href="/assured" className="accent" style={{ fontWeight: 800 }}>
                            Assured overview
                          </Link>{" "}
                          ·{" "}
                          <Link href="/help" className="accent" style={{ fontWeight: 800 }}>
                            Help
                          </Link>
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p style={{ marginTop: 0 }}>
                          This listing is on the <b>Assured sale</b> path, but it is not <b>Assured-eligible</b> yet.
                          Bidding rules still apply when enabled; Assured chat unlocks after eligibility is confirmed.
                        </p>
                        <ul className="listingAsideList">
                          <li>Watch the listing for updates, or ask the seller in chat once available.</li>
                          <li>
                            Read{" "}
                            <Link href="/assured" className="accent" style={{ fontWeight: 800 }}>
                              how Assured works
                            </Link>
                            .
                          </li>
                        </ul>
                      </div>
                    )
                  }
                />

                {action === "chat" && listing.status !== "reserved" ? (
                  listing.saleMode === "assured" && !assuredChatEligible ? (
                    <div className="panel" style={{ marginTop: 18 }}>
                      <div className="rowTitle">Assured chat</div>
                      <p className="muted" style={{ marginTop: 8, lineHeight: 1.7 }}>
                        This listing is not <b>Assured-eligible</b> yet. Assured chat with Refurbico Help will open
                        here after eligibility is confirmed.
                      </p>
                    </div>
                  ) : (
                    <div style={{ marginTop: 18 }}>
                      <ChatClient
                        listingSlug={slug}
                        initialChannel={
                          listing.saleMode === "assured" && assuredChatEligible ? "assured" : initialChatChannel
                        }
                        assuredEligible={assuredChatEligible}
                        assuredChannelOnly={Boolean(listing.saleMode === "assured" && assuredChatEligible)}
                      />
                    </div>
                  )
                ) : null}
                {action === "bid" && listing.status !== "reserved" ? (
                  <div style={{ marginTop: 18 }}>
                    <BidClient listingSlug={slug} bidEndsAt={bidEndsAtIso} biddingAvailable={bidsEnabled} />
                  </div>
                ) : null}
                {listing.status === "reserved" && (action === "chat" || action === "bid") ? (
                  <div className="panel" style={{ marginTop: 18 }}>
                    <div className="rowTitle">Listing reserved</div>
                    <div className="muted" style={{ marginTop: 6, lineHeight: 1.7 }}>
                      Chat and bidding are disabled because this listing has an accepted bid / deal in progress.
                    </div>
                  </div>
                ) : null}
              </div>

              <aside className="listingDetailAside" aria-label="Purchase and related items">
                <div className="listingBuyCard panel">
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                    <span className="badge dark">{conditionTitle}</span>
                    <span className="badge">{conditionTierCaption}</span>
                  </div>
                  <div className="listingBuyPrice accent">{formatINR(listing.price)}</div>
                  <div className="listingBuyMeta">
                    {listing.negotiable ? "Negotiable" : "Fixed price"} · Seller:{" "}
                    <b style={{ color: "rgba(0,0,0,0.88)" }}>{listing.seller.name ?? "—"}</b>
                    {listing.seller.ratingCount > 0 ? (
                      <>
                        {" "}
                        · {(listing.seller.ratingAvg / 100).toFixed(1)}★ ({listing.seller.ratingCount})
                      </>
                    ) : (
                      <> · New seller</>
                    )}
                    <br />
                    {listing.seller.sellerType === "pro" ? "Pro seller" : "Individual seller"}
                    {listing.seller.verificationStatus === "verified" ? " · Verified" : null}
                  </div>
                  <div className="muted" style={{ fontSize: 12, lineHeight: 1.55 }}>
                    <b>Activity:</b> listed {createdAtLabel}
                    {bidCloseLabel ? (
                      <>
                        <br />
                        <b>Bidding closes:</b> {bidCloseLabel}
                      </>
                    ) : null}
                  </div>
                  <div className="listingBuyActions">
                    <a className={!action ? "btn primary" : "btn"} href={`/listing/${encodeURIComponent(slug)}`}>
                      Overview
                    </a>
                    {listing.status === "reserved" ? (
                      <span className="btn" aria-disabled="true">
                        Chat (closed)
                      </span>
                    ) : listing.saleMode === "direct" ? (
                      <a
                        className={action === "chat" ? "btn primary" : "btn"}
                        href={`/listing/${encodeURIComponent(slug)}?action=chat&channel=direct`}
                      >
                        Chat
                      </a>
                    ) : assuredChatEligible ? (
                      <a
                        className={action === "chat" ? "btn primary" : "btn"}
                        href={`/listing/${encodeURIComponent(slug)}?action=chat&channel=assured`}
                      >
                        Assured chat
                      </a>
                    ) : (
                      <span className="btn" aria-disabled="true" title="Assured chat unlocks when eligible">
                        Assured chat (locked)
                      </span>
                    )}
                    {listing.status === "reserved" && bidsEnabled ? (
                      <span className="btn" aria-disabled="true">
                        Bid (closed)
                      </span>
                    ) : bidsEnabled && biddingClosed ? (
                      <span className="btn" aria-disabled="true" title="Bidding has ended">
                        Bid (closed)
                      </span>
                    ) : bidsEnabled ? (
                      <a className={action === "bid" ? "btn primary" : "btn"} href={`/listing/${encodeURIComponent(slug)}?action=bid`}>
                        Bid
                      </a>
                    ) : null}
                  </div>
                </div>

                <div className="listingAsidePanel panel">
                  <div className="rowTitle">Related in {listing.category.name}</div>
                  {related.length ? (
                    <div className="listingRelatedList">
                      {related.map((r) => (
                        <Link key={r.id} href={`/listing/${encodeURIComponent(r.slug)}`} className="listingRelatedItem">
                          <div className="listingRelatedThumb">
                            {r.imageUrl ? <img src={r.imageUrl} alt="" loading="lazy" /> : null}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="listingRelatedTitle">{r.title}</div>
                            <div className="listingRelatedPrice">{formatINR(r.price)}</div>
                            <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                              {conditionGradeTitle(r.condition)}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>
                      No other live listings in this category right now.
                    </p>
                  )}
                </div>

                <div className="listingAsidePanel panel">
                  <div className="rowTitle">{listing.saleMode === "direct" ? "Direct selling" : "Assured path"}</div>
                  {listing.saleMode === "direct" ? (
                    <div className="muted" style={{ fontSize: 13, lineHeight: 1.65 }}>
                      <p style={{ marginTop: 4 }}>
                        You message the seller, agree a price, and close offline. Always inspect in person when
                        possible and use safer payment habits.
                      </p>
                      <p style={{ marginBottom: 0 }}>
                        Refurbico does not hold funds on Direct deals. For inspection-backed purchases, filter for{" "}
                        <Link href="/browse?sale=assured" className="accent" style={{ fontWeight: 800 }}>
                          Assured
                        </Link>{" "}
                        where offered.
                      </p>
                    </div>
                  ) : assuredChatEligible ? (
                    <div className="muted" style={{ fontSize: 13, lineHeight: 1.65 }}>
                      <p style={{ marginTop: 4 }}>
                        Assured chat includes you, the seller, and Refurbico Help on eligible listings for coordination
                        and dispute visibility.
                      </p>
                      <p style={{ marginBottom: 0 }}>
                        <Link href="/assured" className="accent" style={{ fontWeight: 800 }}>
                          Read the Assured program
                        </Link>
                      </p>
                    </div>
                  ) : (
                    <div className="muted" style={{ fontSize: 13, lineHeight: 1.65 }}>
                      <p style={{ marginTop: 4, marginBottom: 0 }}>
                        This listing follows Assured sale rules, but concierge chat is not unlocked until the listing
                        becomes Assured-eligible.
                      </p>
                    </div>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
