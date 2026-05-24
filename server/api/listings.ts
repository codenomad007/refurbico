import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "../db/conn";
import { categories, listingImages, listings, userProfiles, users } from "../db/schema";
import {
  categorySelectShape,
  normalizeCategoryDeliveryScope,
  tryDeliveryScopeQuery
} from "./deliveryScopeSupport";

const ASSURED_CITIES = ["pune", "mumbai"] as const;

export type ListListingsQuery = {
  q?: string;
  category?: string; // category slug
  city?: string;
  condition?: string; // condition_grade
  sellerType?: "individual" | "pro";
  verified?: "1" | "0";
  assured?: "1" | "0";
  /** Listing sale path: direct-only vs Assured-only (matches `listings.sale_mode`). */
  sale?: "direct" | "assured";
  sort?: "new" | "price_asc" | "price_desc";
};

export async function listListings(query: ListListingsQuery) {
  const db = getDb();
  if (!db) return { data: [], meta: { source: "no_db" as const } };

  const q = query.q?.trim();
  const city = query.city?.trim();
  const categorySlug = query.category?.trim();

  const catRows = categorySlug
    ? await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, categorySlug))
    : [];
  const categoryIds = catRows.map((r) => r.id);

  const where = and(
    or(eq(listings.status, "active"), eq(listings.status, "reserved")),
    q ? ilike(listings.title, `%${q}%`) : undefined,
    city ? ilike(listings.city, `%${city}%`) : undefined,
    query.condition ? eq(listings.conditionGrade, query.condition as any) : undefined,
    query.sellerType ? eq(users.sellerType, query.sellerType) : undefined,
    query.verified
      ? eq(users.sellerVerificationStatus, query.verified === "1" ? "verified" : "unverified")
      : undefined,
    query.sale === "direct" || query.sale === "assured" ? eq(listings.saleMode, query.sale) : undefined,
    query.assured
      ? and(
          eq(listings.verificationStatus, query.assured === "1" ? "assured_eligible" : "unverified"),
          query.assured === "1"
            ? sql`lower(${listings.city}) in (${sql.join(
                ASSURED_CITIES.map((c) => sql`${c}`),
                sql`, `
              )})`
            : undefined
        )
      : undefined,
    categoryIds.length ? inArray(listings.categoryId, categoryIds) : undefined
  );

  const orderBy =
    query.sort === "price_asc"
      ? asc(listings.price)
      : query.sort === "price_desc"
        ? desc(listings.price)
        : desc(listings.createdAt);

  const { result: rowsRaw, fromColumn } = await tryDeliveryScopeQuery((includeDs) =>
    db
      .select({
        id: listings.id,
        slug: listings.slug,
        title: listings.title,
        status: listings.status,
        price: listings.price,
        city: listings.city,
        state: listings.state,
        condition: listings.conditionGrade,
        negotiable: listings.negotiable,
        saleMode: listings.saleMode,
        verificationStatus: listings.verificationStatus,
        createdAt: listings.createdAt,
        category: categorySelectShape(includeDs),
        seller: {
          id: users.id,
          sellerType: users.sellerType,
          verificationStatus: users.sellerVerificationStatus,
          ratingAvg: users.ratingAvg,
          ratingCount: users.ratingCount,
          name: userProfiles.name
        }
      })
      .from(listings)
      .innerJoin(categories, eq(categories.id, listings.categoryId))
      .innerJoin(users, eq(users.id, listings.sellerId))
      .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
      .where(where)
      .orderBy(orderBy)
      .limit(40)
  );

  const rows = rowsRaw.map((r) => ({
    ...r,
    category: normalizeCategoryDeliveryScope(r.category, fromColumn)
  }));

  const ids = rows.map((r) => r.id);
  const images =
    ids.length === 0
      ? []
      : await db
          .select({
            listingId: listingImages.listingId,
            url: listingImages.url,
            sortOrder: listingImages.sortOrder
          })
          .from(listingImages)
          .where(inArray(listingImages.listingId, ids))
          .orderBy(asc(listingImages.listingId), asc(listingImages.sortOrder));

  const coverByListingId = new Map<string, string>();
  for (const img of images) {
    if (!coverByListingId.has(img.listingId)) coverByListingId.set(img.listingId, img.url);
  }

  const withImages = rows.map((r) => ({
    ...r,
    imageUrl: coverByListingId.get(r.id) ?? null
  }));

  return { data: withImages, meta: { source: "db" as const, count: withImages.length } };
}

export async function listListingsForUser(userId: string) {
  const db = getDb();
  if (!db) return { data: [], meta: { source: "no_db" as const } };

  const { result: rowsRaw, fromColumn } = await tryDeliveryScopeQuery((includeDs) =>
    db
      .select({
        id: listings.id,
        slug: listings.slug,
        title: listings.title,
        status: listings.status,
        price: listings.price,
        city: listings.city,
        state: listings.state,
        condition: listings.conditionGrade,
        negotiable: listings.negotiable,
        saleMode: listings.saleMode,
        verificationStatus: listings.verificationStatus,
        createdAt: listings.createdAt,
        category: categorySelectShape(includeDs)
      })
      .from(listings)
      .innerJoin(categories, eq(categories.id, listings.categoryId))
      .where(eq(listings.sellerId, userId))
      .orderBy(desc(listings.createdAt))
      .limit(80)
  );

  const rows = rowsRaw.map((r) => ({
    ...r,
    category: normalizeCategoryDeliveryScope(r.category, fromColumn)
  }));

  const ids = rows.map((r) => r.id);
  const images =
    ids.length === 0
      ? []
      : await db
          .select({
            listingId: listingImages.listingId,
            url: listingImages.url,
            sortOrder: listingImages.sortOrder
          })
          .from(listingImages)
          .where(inArray(listingImages.listingId, ids))
          .orderBy(asc(listingImages.listingId), asc(listingImages.sortOrder));

  const coverByListingId = new Map<string, string>();
  for (const img of images) {
    if (!coverByListingId.has(img.listingId)) coverByListingId.set(img.listingId, img.url);
  }

  const withImages = rows.map((r) => ({
    ...r,
    imageUrl: coverByListingId.get(r.id) ?? null
  }));

  return { data: withImages, meta: { source: "db" as const, count: withImages.length } };
}

