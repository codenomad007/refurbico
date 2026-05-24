import { desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "../db/conn";
import { categories, listings, offers, userProfiles, users } from "../db/schema";

async function assertAdmin(userId: string) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };
  const r = await db.select({ role: users.role }).from(users).where(eq(users.id, userId)).limit(1);
  if (!r[0] || r[0].role !== "admin") return { error: "forbidden" as const };
  return { ok: true as const };
}

export async function adminStats(requesterId: string) {
  const gate = await assertAdmin(requesterId);
  if ("error" in gate) return gate;
  const db = getDb()!;

  const [[lc], [uc], [bc], [ac], [rc]] = await Promise.all([
    db.select({ n: sql<number>`cast(count(*) as int)`.mapWith(Number) }).from(listings),
    db.select({ n: sql<number>`cast(count(*) as int)`.mapWith(Number) }).from(users),
    db.select({ n: sql<number>`cast(count(*) as int)`.mapWith(Number) }).from(offers),
    db.select({ n: sql<number>`cast(count(*) as int)`.mapWith(Number) }).from(offers).where(eq(offers.status, "accepted")),
    db.select({ n: sql<number>`cast(count(*) as int)`.mapWith(Number) }).from(listings).where(eq(listings.status, "reserved"))
  ]);

  return {
    data: {
      listings: lc?.n ?? 0,
      users: uc?.n ?? 0,
      bids: bc?.n ?? 0,
      acceptedBids: ac?.n ?? 0,
      reservedListings: rc?.n ?? 0
    }
  };
}

export async function adminListListings(requesterId: string) {
  const gate = await assertAdmin(requesterId);
  if ("error" in gate) return gate;
  const db = getDb()!;

  const rows = await db
    .select({
      id: listings.id,
      slug: listings.slug,
      title: listings.title,
      price: listings.price,
      saleMode: listings.saleMode,
      status: listings.status,
      verificationStatus: listings.verificationStatus,
      city: listings.city,
      createdAt: listings.createdAt,
      categoryName: categories.name,
      sellerEmail: users.email
    })
    .from(listings)
    .innerJoin(categories, eq(categories.id, listings.categoryId))
    .innerJoin(users, eq(users.id, listings.sellerId))
    .orderBy(desc(listings.createdAt))
    .limit(200);

  return { data: rows };
}

export async function adminListUsers(requesterId: string) {
  const gate = await assertAdmin(requesterId);
  if ("error" in gate) return gate;
  const db = getDb()!;

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      sellerType: users.sellerType,
      sellerVerificationStatus: users.sellerVerificationStatus,
      createdAt: users.createdAt,
      name: userProfiles.name
    })
    .from(users)
    .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
    .orderBy(desc(users.createdAt))
    .limit(200);

  return { data: rows };
}

export async function adminListBids(requesterId: string) {
  const gate = await assertAdmin(requesterId);
  if ("error" in gate) return gate;
  const db = getDb()!;
  const buyer = alias(users, "bid_buyer");

  const rows = await db
    .select({
      id: offers.id,
      amount: offers.amount,
      status: offers.status,
      type: offers.type,
      createdAt: offers.createdAt,
      listingTitle: listings.title,
      listingSlug: listings.slug,
      buyerEmail: buyer.email
    })
    .from(offers)
    .innerJoin(listings, eq(listings.id, offers.listingId))
    .innerJoin(buyer, eq(buyer.id, offers.buyerId))
    .orderBy(desc(offers.createdAt))
    .limit(200);

  return { data: rows };
}

/** Listings in deal flow (accepted bid / reserved). */
export async function adminListSold(requesterId: string) {
  const gate = await assertAdmin(requesterId);
  if ("error" in gate) return gate;
  const db = getDb()!;

  const rows = await db
    .select({
      id: listings.id,
      slug: listings.slug,
      title: listings.title,
      price: listings.price,
      status: listings.status,
      saleMode: listings.saleMode,
      updatedAt: listings.updatedAt,
      sellerEmail: users.email
    })
    .from(listings)
    .innerJoin(users, eq(users.id, listings.sellerId))
    .where(eq(listings.status, "reserved"))
    .orderBy(desc(listings.updatedAt))
    .limit(200);

  return { data: rows };
}
