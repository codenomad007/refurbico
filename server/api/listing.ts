import { and, asc, desc, eq, inArray, ne, or } from "drizzle-orm";
import { getDb } from "../db/conn";
import { categories, listingImages, listings, userProfiles, users } from "../db/schema";
import {
  categorySelectShape,
  normalizeCategoryDeliveryScope,
  tryDeliveryScopeQuery
} from "./deliveryScopeSupport";

export async function getListingBySlug({ slug }: { slug: string }) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const { result: rowsRaw, fromColumn } = await tryDeliveryScopeQuery((includeDs) =>
    db
      .select({
        id: listings.id,
        slug: listings.slug,
        title: listings.title,
        description: listings.description,
        price: listings.price,
        city: listings.city,
        state: listings.state,
        condition: listings.conditionGrade,
        negotiable: listings.negotiable,
        saleMode: listings.saleMode,
        status: listings.status,
        verificationStatus: listings.verificationStatus,
        bidEndsAt: listings.bidEndsAt,
        createdAt: listings.createdAt,
        updatedAt: listings.updatedAt,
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
      .where(eq(listings.slug, slug))
      .limit(1)
  );

  const rows = rowsRaw.map((r) => ({
    ...r,
    category: normalizeCategoryDeliveryScope(r.category, fromColumn)
  }));

  const row = rows[0];
  if (!row) return { error: "listing_not_found" as const };

  const imgs = await db
    .select({ url: listingImages.url, sortOrder: listingImages.sortOrder })
    .from(listingImages)
    .where(eq(listingImages.listingId, row.id))
    .orderBy(asc(listingImages.sortOrder), asc(listingImages.url))
    .limit(12);

  return {
    data: {
      ...row,
      imageUrl: imgs[0]?.url ?? null,
      images: imgs.map((i) => i.url)
    }
  };
}

export type RelatedListing = {
  id: string;
  slug: string;
  title: string;
  price: number;
  imageUrl: string | null;
  condition: string;
};

/** Same-category listings for PDP sidebar (excludes current). */
export async function listRelatedListings({
  excludeListingId,
  categorySlug,
  limit = 6
}: {
  excludeListingId: string;
  categorySlug: string;
  limit?: number;
}): Promise<RelatedListing[]> {
  const db = getDb();
  if (!db) return [];

  const rows = await db
    .select({
      id: listings.id,
      slug: listings.slug,
      title: listings.title,
      price: listings.price,
      condition: listings.conditionGrade
    })
    .from(listings)
    .innerJoin(categories, eq(categories.id, listings.categoryId))
    .where(
      and(
        eq(categories.slug, categorySlug),
        ne(listings.id, excludeListingId),
        or(eq(listings.status, "active"), eq(listings.status, "reserved"))
      )
    )
    .orderBy(desc(listings.createdAt))
    .limit(limit);

  if (!rows.length) return [];

  const ids = rows.map((r) => r.id);
  const imgs = await db
    .select({
      listingId: listingImages.listingId,
      url: listingImages.url,
      sortOrder: listingImages.sortOrder
    })
    .from(listingImages)
    .where(inArray(listingImages.listingId, ids))
    .orderBy(asc(listingImages.listingId), asc(listingImages.sortOrder), asc(listingImages.url));

  const coverBy = new Map<string, string>();
  for (const img of imgs) {
    if (!coverBy.has(img.listingId)) coverBy.set(img.listingId, img.url);
  }

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    price: r.price,
    condition: r.condition,
    imageUrl: coverBy.get(r.id) ?? null
  }));
}

