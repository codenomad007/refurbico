import { and, asc, eq, sql } from "drizzle-orm";
import { getDb } from "../db/conn";
import { listings, offers } from "../db/schema";

export async function listOffersByListingSlug({ listingSlug }: { listingSlug: string }) {
  const db = getDb();
  if (!db) return { data: [], meta: { source: "no_db" as const } };

  const listingRows = await db
    .select({
      id: listings.id,
      saleMode: listings.saleMode,
      bidEndsAt: listings.bidEndsAt
    })
    .from(listings)
    .where(eq(listings.slug, listingSlug))
    .limit(1);
  const listing = listingRows[0];
  if (!listing) return { error: "listing_not_found" as const };

  const biddingAvailable = listing.saleMode !== "direct";
  const bidEndsAtIso = listing.bidEndsAt ? new Date(listing.bidEndsAt).toISOString() : null;

  if (!biddingAvailable) {
    return {
      data: [],
      meta: {
        source: "db" as const,
        count: 0,
        biddingAvailable: false as const,
        bidEndsAt: null as null
      }
    };
  }

  const rows = await db
    .select({
      id: offers.id,
      type: offers.type,
      amount: offers.amount,
      status: offers.status,
      note: offers.note,
      createdAt: offers.createdAt,
      buyerId: offers.buyerId,
      sellerId: offers.sellerId
    })
    .from(offers)
    .where(and(eq(offers.listingId, listing.id), eq(offers.type, "bid")))
    .orderBy(asc(offers.createdAt))
    .limit(100);

  return {
    data: rows,
    meta: {
      source: "db" as const,
      count: rows.length,
      biddingAvailable: true as const,
      bidEndsAt: bidEndsAtIso
    }
  };
}

export async function placeOffer({
  listingSlug,
  buyerId,
  amount,
  note
}: {
  listingSlug: string;
  buyerId: string;
  amount: number;
  note?: string;
}) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const listingRows = await db
    .select({
      id: listings.id,
      sellerId: listings.sellerId,
      status: listings.status,
      saleMode: listings.saleMode,
      bidEndsAt: listings.bidEndsAt
    })
    .from(listings)
    .where(eq(listings.slug, listingSlug))
    .limit(1);
  const listing = listingRows[0];
  if (!listing) return { error: "listing_not_found" as const };
  if (listing.status !== "active") return { error: "listing_not_available" as const };
  if (listing.saleMode === "direct") return { error: "bidding_not_available" as const };

  if (buyerId === listing.sellerId) return { error: "self_offer_not_allowed" as const };

  const amt = Math.floor(Number(amount));
  if (!Number.isFinite(amt) || amt <= 0) return { error: "invalid_amount" as const };

  if (listing.bidEndsAt) {
    const end = new Date(listing.bidEndsAt);
    if (Number.isFinite(end.getTime()) && end.getTime() < Date.now()) {
      return { error: "bidding_closed" as const };
    }
  }

  const rows = await db
    .insert(offers)
    .values({
      listingId: listing.id,
      buyerId,
      sellerId: listing.sellerId,
      type: "bid",
      amount: amt,
      status: "placed",
      note: (note ?? "").slice(0, 400)
    })
    .returning({ id: offers.id, createdAt: offers.createdAt });

  return { data: rows[0]! };
}

export async function decideOffer({
  offerId,
  sellerId,
  decision
}: {
  offerId: string;
  sellerId: string;
  decision: "accept" | "reject";
}) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  return await db.transaction(async (tx) => {
    const row = await tx
      .select({ id: offers.id, sellerId: offers.sellerId, status: offers.status, listingId: offers.listingId })
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1);
    const offer = row[0];
    if (!offer) return { error: "offer_not_found" as const };
    if (offer.sellerId !== sellerId) return { error: "not_seller" as const };
    if (offer.status !== "placed") return { error: "not_placeable_state" as const };

    if (decision === "reject") {
      const updated = await tx
        .update(offers)
        .set({ status: "rejected" })
        .where(and(eq(offers.id, offerId), eq(offers.status, "placed")))
        .returning({ id: offers.id, status: offers.status, updatedAt: offers.updatedAt });
      if (!updated[0]) return { error: "conflict" as const };
      return { data: updated[0] };
    }

    // Accept: accept this offer, reject other placed offers, reserve listing.
    const accepted = await tx
      .update(offers)
      .set({ status: "accepted" })
      .where(and(eq(offers.id, offerId), eq(offers.status, "placed")))
      .returning({ id: offers.id, status: offers.status, updatedAt: offers.updatedAt });
    if (!accepted[0]) return { error: "conflict" as const };

    await tx
      .update(offers)
      .set({ status: "rejected" })
      .where(and(eq(offers.listingId, offer.listingId), eq(offers.status, "placed"), sql`${offers.id} <> ${offerId}`));

    // Reserve listing (deal closed / pending completion)
    await tx.update(listings).set({ status: "reserved" }).where(eq(listings.id, offer.listingId));

    return { data: accepted[0] };
  });
}
