import "dotenv/config";

import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { closeDb, getDb } from "./conn";
import { categories, listingImages, listings, userProfiles, users, wallets } from "./schema";

function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

const categorySeed: Array<{
  name: string;
  priorityRank: number;
  deliveryScope: "local" | "nationwide";
  isComingSoon?: boolean;
}> = [
  { name: "Phones", priorityRank: 100, deliveryScope: "nationwide" },
  { name: "Laptops", priorityRank: 95, deliveryScope: "nationwide" },
  { name: "TVs", priorityRank: 90, deliveryScope: "local" },
  { name: "Bikes & Scooters", priorityRank: 85, deliveryScope: "local" }
];

const db = getDb();
if (!db) {
  throw new Error("DATABASE_URL not set; cannot seed categories.");
}

// 1) Categories
await db
  .insert(categories)
  .values(
    categorySeed.map((c) => ({
      name: c.name,
      slug: slugify(c.name),
      priorityRank: c.priorityRank,
      deliveryScope: c.deliveryScope,
      isComingSoon: c.isComingSoon ?? false,
      isActive: true
    }))
  )
  .onConflictDoNothing();

// 2) Demo sellers + profiles (for browse UI)
const demoPasswordHash = await bcrypt.hash("password123", 10);
const demoUsers = [
  {
    email: "buyer@refurbico.dev",
    phone: "9000000000",
    passwordHash: demoPasswordHash,
    role: "buyer" as const,
    sellerType: "individual" as const,
    sellerVerificationStatus: "unverified" as const,
    ratingAvg: 0,
    ratingCount: 0
  },
  {
    email: "pro.seller@refurbico.dev",
    phone: "9000000001",
    passwordHash: demoPasswordHash,
    role: "seller" as const,
    sellerType: "pro" as const,
    sellerVerificationStatus: "verified" as const,
    ratingAvg: 460,
    ratingCount: 128
  },
  {
    email: "individual@refurbico.dev",
    phone: "9000000002",
    passwordHash: demoPasswordHash,
    role: "seller" as const,
    sellerType: "individual" as const,
    sellerVerificationStatus: "unverified" as const,
    ratingAvg: 420,
    ratingCount: 24
  }
];

await db.insert(users).values(demoUsers).onConflictDoNothing();

const helpEmail = "help@refurbico.com";
const helpPasswordHash = await bcrypt.hash("helprefurbico", 10);
await db
  .insert(users)
  .values({
    email: helpEmail,
    phone: "9000000088",
    passwordHash: helpPasswordHash,
    role: "admin",
    sellerType: "individual",
    sellerVerificationStatus: "verified",
    ratingAvg: 0,
    ratingCount: 0
  })
  .onConflictDoNothing();

const helpRow = await db.select({ id: users.id }).from(users).where(eq(users.email, helpEmail)).limit(1);
if (helpRow[0]) {
  await db.insert(wallets).values({ userId: helpRow[0].id, balancePaise: 0 }).onConflictDoNothing();
  await db
    .insert(userProfiles)
    .values({ userId: helpRow[0].id, name: "Refurbico Help", city: "Pune", state: "MH" })
    .onConflictDoNothing();
}

const allUserIds = await db.select({ id: users.id }).from(users);
if (allUserIds.length) {
  await db
    .insert(wallets)
    .values(allUserIds.map((u) => ({ userId: u.id, balancePaise: 0 })))
    .onConflictDoNothing();
}

const sellerRows = await db
  .select({
    id: users.id,
    email: users.email,
    sellerType: users.sellerType,
    sellerVerificationStatus: users.sellerVerificationStatus
  })
  .from(users)
  .where(inArray(users.email, demoUsers.map((u) => u.email)));

const proSellerId = sellerRows.find((u) => u.email === "pro.seller@refurbico.dev")?.id;
const indSellerId = sellerRows.find((u) => u.email === "individual@refurbico.dev")?.id;

if (proSellerId) {
  await db
    .insert(userProfiles)
    .values({ userId: proSellerId, name: "Refurbico Pro Seller", city: "Pune", state: "MH" })
    .onConflictDoNothing();
}
if (indSellerId) {
  await db
    .insert(userProfiles)
    .values({ userId: indSellerId, name: "Individual Seller", city: "Mumbai", state: "MH" })
    .onConflictDoNothing();
}

// 3) Demo listings (for browse UI)
const catRows = await db
  .select({ id: categories.id, slug: categories.slug })
  .from(categories)
  .where(inArray(categories.slug, categorySeed.map((c) => slugify(c.name))));
const catIdBySlug = new Map(catRows.map((c) => [c.slug, c.id]));

function listingSlug(title: string) {
  // Stable slug so repeated seeds + image attach stay predictable.
  return `${slugify(title)}-demo`;
}

function coverUrl(seed: string) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/900/600`;
}

type ListingDef = {
  title: string;
  categorySlug: string;
  city: string;
  state: string;
  conditionGrade: string;
  price: number;
  sellerId?: string;
  verificationStatus: string;
  /** Three placeholder photos per listing (Picsum seeds → stable URLs). */
  imageSeeds: [string, string, string];
};

const demoListingDefs: ListingDef[] = [
  {
    title: "iPhone 13 128GB (Refurbished) + invoice",
    categorySlug: "phones",
    city: "Pune",
    state: "MH",
    conditionGrade: "refurbished",
    price: 37999,
    sellerId: proSellerId,
    verificationStatus: "assured_eligible",
    imageSeeds: ["refurbico-phone-iphone-a", "refurbico-phone-iphone-b", "refurbico-phone-iphone-c"]
  },
  {
    title: "Samsung Galaxy S21 FE (Good) — bill available",
    categorySlug: "phones",
    city: "Mumbai",
    state: "MH",
    conditionGrade: "good",
    price: 21999,
    sellerId: indSellerId,
    verificationStatus: "unverified",
    imageSeeds: ["refurbico-phone-android-a", "refurbico-phone-android-b", "refurbico-phone-android-c"]
  },
  {
    title: "Dell Latitude i5 16GB/512GB (Open-box)",
    categorySlug: "laptops",
    city: "Pune",
    state: "MH",
    conditionGrade: "open_box",
    price: 28999,
    sellerId: proSellerId,
    verificationStatus: "assured_eligible",
    imageSeeds: ["refurbico-laptop-dell-a", "refurbico-laptop-dell-b", "refurbico-laptop-dell-c"]
  },
  {
    title: "HP Pavilion Ryzen 5 (Fair) — negotiable",
    categorySlug: "laptops",
    city: "Mumbai",
    state: "MH",
    conditionGrade: "fair",
    price: 19999,
    sellerId: indSellerId,
    verificationStatus: "unverified",
    imageSeeds: ["refurbico-laptop-hp-a", "refurbico-laptop-hp-b", "refurbico-laptop-hp-c"]
  },
  {
    title: "Samsung 43-inch Smart TV (Like New) with box",
    categorySlug: "tvs",
    city: "Mumbai",
    state: "MH",
    conditionGrade: "like_new",
    price: 17999,
    sellerId: proSellerId,
    verificationStatus: "assured_eligible",
    imageSeeds: ["refurbico-tv-samsung-a", "refurbico-tv-samsung-b", "refurbico-tv-samsung-c"]
  },
  {
    title: "Mi 32-inch LED TV (Fair) — pickup only",
    categorySlug: "tvs",
    city: "Pune",
    state: "MH",
    conditionGrade: "fair",
    price: 5999,
    sellerId: indSellerId,
    verificationStatus: "unverified",
    imageSeeds: ["refurbico-tv-mi-a", "refurbico-tv-mi-b", "refurbico-tv-mi-c"]
  },
  {
    title: "Honda Activa 5G (Good) — service record",
    categorySlug: "bikes-and-scooters",
    city: "Pune",
    state: "MH",
    conditionGrade: "good",
    price: 48999,
    sellerId: proSellerId,
    verificationStatus: "assured_eligible",
    imageSeeds: ["refurbico-scooter-activa-a", "refurbico-scooter-activa-b", "refurbico-scooter-activa-c"]
  },
  {
    title: "Suzuki Access 125 (Good) — single owner",
    categorySlug: "bikes-and-scooters",
    city: "Mumbai",
    state: "MH",
    conditionGrade: "good",
    price: 52999,
    sellerId: indSellerId,
    verificationStatus: "unverified",
    imageSeeds: ["refurbico-scooter-access-a", "refurbico-scooter-access-b", "refurbico-scooter-access-c"]
  }
];

const demoListings = demoListingDefs
  .filter((x) => x.sellerId && catIdBySlug.get(x.categorySlug))
  .map((x) => ({
    sellerId: x.sellerId!,
    title: x.title,
    slug: listingSlug(x.title),
    description: "",
    categoryId: catIdBySlug.get(x.categorySlug)!,
    conditionGrade: x.conditionGrade as any,
    price: x.price,
    negotiable: true,
    city: x.city,
    state: x.state,
    saleMode: (x.verificationStatus === "assured_eligible" ? "assured" : "direct") as "assured" | "direct",
    status: "active" as const,
    verificationStatus: x.verificationStatus as any,
    bidEndsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
  }));

const demoSlugs = demoListingDefs
  .filter((x) => x.sellerId && catIdBySlug.get(x.categorySlug))
  .map((x) => listingSlug(x.title));

// Fresh demo listings: remove previous demo rows (cascade clears images/offers/etc.)
const existingDemo = await db.select({ id: listings.id }).from(listings).where(inArray(listings.slug, demoSlugs));
if (existingDemo.length) {
  await db.delete(listings).where(
    inArray(
      listings.id,
      existingDemo.map((r) => r.id)
    )
  );
}

if (demoListings.length) {
  await db.insert(listings).values(demoListings);
}

// 4) Listing images: 3 photos per listing
const demoListingRows = await db
  .select({ id: listings.id, slug: listings.slug })
  .from(listings)
  .where(inArray(listings.slug, demoSlugs));

const listingIdBySlug = new Map(demoListingRows.map((r) => [r.slug, r.id]));

if (demoListingRows.length) {
  const imageRows = demoListingDefs.flatMap((x) => {
    const slug = listingSlug(x.title);
    const listingId = listingIdBySlug.get(slug);
    if (!listingId) return [];
    return x.imageSeeds.map((seed, idx) => ({
      listingId,
      url: coverUrl(seed),
      sortOrder: idx
    }));
  });

  if (imageRows.length) await db.insert(listingImages).values(imageRows);
}

await closeDb();

