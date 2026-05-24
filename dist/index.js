// server/index.ts
import "dotenv/config";
import express from "express";
import next from "next";

// server/api/authService.ts
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

// server/db/conn.ts
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
var { Pool } = pg;
var _pool = null;
var _db = null;
var _readPool = null;
var _readDb = null;
function getPool() {
  if (_pool) return _pool;
  if (!process.env.DATABASE_URL) return null;
  _pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return _pool;
}
function getDb() {
  if (_db) return _db;
  const pool = getPool();
  if (!pool) return null;
  _db = drizzle(pool);
  return _db;
}
function getPoolRead() {
  const readUrl = process.env.DATABASE_READ_URL?.trim();
  if (!readUrl) return getPool();
  if (_readPool) return _readPool;
  if (!process.env.DATABASE_URL) return null;
  _readPool = new Pool({ connectionString: readUrl });
  return _readPool;
}
function getDbRead() {
  if (!process.env.DATABASE_READ_URL?.trim()) return getDb();
  if (_readDb) return _readDb;
  const pool = getPoolRead();
  if (!pool) return getDb();
  _readDb = drizzle(pool);
  return _readDb;
}

// server/db/schema.ts
import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar
} from "drizzle-orm/pg-core";
var userRoleEnum = pgEnum("user_role", ["buyer", "seller", "refurbisher", "admin", "ops"]);
var sellerTypeEnum = pgEnum("seller_type", ["individual", "pro"]);
var sellerVerificationEnum = pgEnum("seller_verification_status", [
  "unverified",
  "pending",
  "verified",
  "rejected"
]);
var saleModeEnum = pgEnum("sale_mode", ["direct", "assured", "both"]);
var listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "pending_review",
  "active",
  "reserved",
  "sold",
  "blocked",
  "expired"
]);
var listingVerificationEnum = pgEnum("listing_verification_status", [
  "unverified",
  "pending_review",
  "assured_eligible",
  "inspected_verified",
  "blocked"
]);
var conditionGradeEnum = pgEnum("condition_grade", [
  "refurbished",
  "open_box",
  "like_new",
  "good",
  "fair",
  "parts"
]);
var conversationChannelEnum = pgEnum("conversation_channel", ["direct", "assured"]);
var deliveryScopeEnum = pgEnum("delivery_scope", ["local", "nationwide"]);
var users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 320 }).notNull().unique(),
    phone: varchar("phone", { length: 32 }),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull().default("buyer"),
    sellerType: sellerTypeEnum("seller_type").notNull().default("individual"),
    sellerVerificationStatus: sellerVerificationEnum("seller_verification_status").notNull().default("unverified"),
    ratingAvg: integer("rating_avg").notNull().default(0),
    // store as 0-500 for 0.00..5.00 (x100)
    ratingCount: integer("rating_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("users_role_idx").on(t.role)]
);
var userProfiles = pgTable("user_profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  city: text("city"),
  state: text("state"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => sql`now()`)
});
var categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    parentId: uuid("parent_id").references(() => categories.id, { onDelete: "set null" }),
    deliveryScope: deliveryScopeEnum("delivery_scope").notNull().default("local"),
    isActive: boolean("is_active").notNull().default(true),
    isComingSoon: boolean("is_coming_soon").notNull().default(false),
    priorityRank: integer("priority_rank").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("categories_parent_idx").on(t.parentId)]
);
var brands = pgTable(
  "brands",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("brands_slug_idx").on(t.slug)]
);
var listings = pgTable(
  "listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sellerId: uuid("seller_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: varchar("slug", { length: 220 }).notNull().unique(),
    description: text("description").notNull().default(""),
    categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
    brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
    conditionGrade: conditionGradeEnum("condition_grade").notNull(),
    price: integer("price").notNull(),
    negotiable: boolean("negotiable").notNull().default(true),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: varchar("pincode", { length: 12 }),
    saleMode: saleModeEnum("sale_mode").notNull().default("both"),
    warrantyAvailable: boolean("warranty_available").notNull().default(false),
    invoiceAvailable: boolean("invoice_available").notNull().default(false),
    accessoriesIncluded: text("accessories_included").notNull().default(""),
    defects: text("defects").notNull().default(""),
    status: listingStatusEnum("status").notNull().default("pending_review"),
    verificationStatus: listingVerificationEnum("verification_status").notNull().default("unverified"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => sql`now()`)
  },
  (t) => [
    index("listings_category_idx").on(t.categoryId),
    index("listings_seller_idx").on(t.sellerId),
    index("listings_city_idx").on(t.city),
    index("listings_status_idx").on(t.status)
  ]
);
var listingImages = pgTable(
  "listing_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    sortOrder: integer("sort_order").notNull().default(0)
  },
  (t) => [index("listing_images_listing_idx").on(t.listingId)]
);
var orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  buyerId: uuid("buyer_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  sellerId: uuid("seller_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  mode: saleModeEnum("mode").notNull().default("assured"),
  status: text("status").notNull().default("initiated"),
  subtotal: integer("subtotal").notNull().default(0),
  fees: integer("fees").notNull().default(0),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  total: integer("total").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});
var orderItems = pgTable(
  "order_items",
  {
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    listingId: uuid("listing_id").notNull().references(() => listings.id, { onDelete: "restrict" }),
    priceSnapshot: integer("price_snapshot").notNull(),
    titleSnapshot: text("title_snapshot").notNull(),
    conditionSnapshot: conditionGradeEnum("condition_snapshot").notNull()
  },
  (t) => [primaryKey({ columns: [t.orderId, t.listingId] })]
);
var reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    reviewerId: uuid("reviewer_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    revieweeId: uuid("reviewee_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    rating: integer("rating").notNull(),
    // 1..5
    comment: text("comment").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("reviews_reviewee_idx").on(t.revieweeId)]
);
var inspectionRequests = pgTable("inspection_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  listingId: uuid("listing_id").notNull().references(() => listings.id, { onDelete: "restrict" }),
  sellerId: uuid("seller_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  status: text("status").notNull().default("requested"),
  city: text("city").notNull(),
  assignedProviderType: text("assigned_provider_type").notNull().default("partner"),
  // partner|in_house
  assignedProviderId: text("assigned_provider_id"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});
var inspectionReports = pgTable("inspection_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  inspectionRequestId: uuid("inspection_request_id").notNull().references(() => inspectionRequests.id, { onDelete: "cascade" }),
  result: text("result").notNull().default("pending"),
  // pass|fail|mismatch|pending
  summary: text("summary").notNull().default(""),
  scoresJson: jsonb("scores_json").notNull().default({}),
  photosJson: jsonb("photos_json").notNull().default([]),
  serialsJson: jsonb("serials_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});
var conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id").references(() => listings.id, { onDelete: "cascade" }),
    channel: conversationChannelEnum("channel").notNull().default("direct"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("conversations_listing_channel_idx").on(t.listingId, t.channel)]
);
var conversationParticipants = pgTable(
  "conversation_participants",
  {
    conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    primaryKey({ columns: [t.conversationId, t.userId] }),
    index("conversation_participants_user_idx").on(t.userId)
  ]
);
var messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId)]
);
var offerTypeEnum = pgEnum("offer_type", ["bid", "offer"]);
var offerStatusEnum = pgEnum("offer_status", ["placed", "accepted", "rejected", "withdrawn"]);
var offers = pgTable(
  "offers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    buyerId: uuid("buyer_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    sellerId: uuid("seller_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    type: offerTypeEnum("type").notNull().default("offer"),
    amount: integer("amount").notNull(),
    status: offerStatusEnum("status").notNull().default("placed"),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => sql`now()`)
  },
  (t) => [
    index("offers_listing_idx").on(t.listingId),
    index("offers_seller_idx").on(t.sellerId),
    index("offers_buyer_idx").on(t.buyerId),
    index("offers_status_idx").on(t.status)
  ]
);
var wallets = pgTable("wallets", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  balancePaise: integer("balance_paise").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => sql`now()`)
});
var walletTxnTypeEnum = pgEnum("wallet_txn_type", ["credit", "debit", "hold", "release"]);
var walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    amountPaise: integer("amount_paise").notNull(),
    type: walletTxnTypeEnum("type").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("wallet_txns_user_idx").on(t.userId)]
);

// server/api/authService.ts
async function createUserWithWallet(input) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const email = input.email.trim().toLowerCase();
  if (!email || !input.password) return { error: "missing_fields" };
  if (input.password.length < 6) return { error: "weak_password" };
  const passwordHash = await bcrypt.hash(input.password, 10);
  try {
    const rows = await db.insert(users).values({
      email,
      passwordHash,
      role: "buyer"
    }).returning({ id: users.id, email: users.email });
    const user = rows[0];
    await db.insert(wallets).values({ userId: user.id, balancePaise: 0 }).onConflictDoNothing();
    if (input.name?.trim()) {
      await db.insert(userProfiles).values({ userId: user.id, name: input.name.trim() }).onConflictDoNothing();
    }
    return { data: { id: user.id, email: user.email } };
  } catch {
    return { error: "email_taken" };
  }
}
async function verifyLogin(email, password) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const e = email.trim().toLowerCase();
  const rows = await db.select({
    id: users.id,
    email: users.email,
    passwordHash: users.passwordHash
  }).from(users).where(eq(users.email, e)).limit(1);
  const user = rows[0];
  if (!user) return { error: "invalid_credentials" };
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return { error: "invalid_credentials" };
  return { data: { id: user.id, email: user.email } };
}
async function getUserProfile(userId) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const rows = await db.select({
    id: users.id,
    email: users.email,
    phone: users.phone,
    role: users.role,
    sellerType: users.sellerType,
    sellerVerificationStatus: users.sellerVerificationStatus,
    name: userProfiles.name,
    city: userProfiles.city,
    state: userProfiles.state,
    avatarUrl: userProfiles.avatarUrl
  }).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u) return { error: "not_found" };
  return { data: u };
}
async function updateUserProfile(userId, input) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const phone = input.phone === void 0 ? void 0 : input.phone?.trim() ? input.phone.trim().slice(0, 32) : null;
  if (phone !== void 0) {
    await db.update(users).set({ phone }).where(eq(users.id, userId));
  }
  const name = input.name === void 0 ? void 0 : input.name?.trim() || null;
  const city = input.city === void 0 ? void 0 : input.city?.trim() || null;
  const state = input.state === void 0 ? void 0 : input.state?.trim() || null;
  const avatarUrl = input.avatarUrl === void 0 ? void 0 : input.avatarUrl?.trim().slice(0, 2e3) || null;
  const hasProfilePatch = name !== void 0 || city !== void 0 || state !== void 0 || avatarUrl !== void 0;
  if (hasProfilePatch) {
    const cur = await db.select({
      name: userProfiles.name,
      city: userProfiles.city,
      state: userProfiles.state,
      avatarUrl: userProfiles.avatarUrl
    }).from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
    const merged = {
      name: name !== void 0 ? name : cur[0]?.name ?? null,
      city: city !== void 0 ? city : cur[0]?.city ?? null,
      state: state !== void 0 ? state : cur[0]?.state ?? null,
      avatarUrl: avatarUrl !== void 0 ? avatarUrl : cur[0]?.avatarUrl ?? null
    };
    if (cur[0]) {
      await db.update(userProfiles).set(merged).where(eq(userProfiles.userId, userId));
    } else {
      await db.insert(userProfiles).values({ userId, ...merged });
    }
  }
  return getUserProfile(userId);
}
async function getWallet(userId) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const rows = await db.select({ balancePaise: wallets.balancePaise }).from(wallets).where(eq(wallets.userId, userId)).limit(1);
  const bal = rows[0]?.balancePaise ?? 0;
  return { data: { balancePaise: bal } };
}

// server/api/categories.ts
import { desc } from "drizzle-orm";

// server/api/deliveryScopeSupport.ts
function inferDeliveryScopeFromCategorySlug(slug) {
  const s = slug.trim().toLowerCase();
  if (s === "phones" || s === "laptops") return "nationwide";
  return "local";
}
function isMissingDeliveryScopeColumn(err) {
  const e = err;
  const code = e?.cause?.code ?? err.code;
  const msg = `${e?.cause?.message ?? ""} ${e?.message ?? ""} ${err}`.toLowerCase();
  return code === "42703" || msg.includes("delivery_scope");
}
var deliveryScopeColumnOk = null;
var deliveryScopeRetryAfterMs = 0;
function categorySelectShape(includeDeliveryScope) {
  const base = {
    id: categories.id,
    name: categories.name,
    slug: categories.slug
  };
  return includeDeliveryScope ? { ...base, deliveryScope: categories.deliveryScope } : base;
}
async function tryDeliveryScopeQuery(run) {
  const now = Date.now();
  if (deliveryScopeColumnOk !== true && now >= deliveryScopeRetryAfterMs) {
    deliveryScopeColumnOk = null;
  }
  if (deliveryScopeColumnOk === true) {
    return { result: await run(true), fromColumn: true };
  }
  if (deliveryScopeColumnOk === false && now < deliveryScopeRetryAfterMs) {
    return { result: await run(false), fromColumn: false };
  }
  try {
    const result = await run(true);
    deliveryScopeColumnOk = true;
    deliveryScopeRetryAfterMs = 0;
    return { result, fromColumn: true };
  } catch (err) {
    if (!isMissingDeliveryScopeColumn(err)) throw err;
    deliveryScopeColumnOk = false;
    deliveryScopeRetryAfterMs = Date.now() + 6e4;
    return { result: await run(false), fromColumn: false };
  }
}
function normalizeCategoryDeliveryScope(category, fromColumn) {
  const ds = fromColumn && "deliveryScope" in category && category.deliveryScope != null ? category.deliveryScope : inferDeliveryScopeFromCategorySlug(category.slug);
  return { ...category, deliveryScope: ds };
}

// server/api/categories.ts
var categoryColumnsNoScope = {
  id: categories.id,
  name: categories.name,
  slug: categories.slug,
  parentId: categories.parentId,
  isActive: categories.isActive,
  isComingSoon: categories.isComingSoon,
  priorityRank: categories.priorityRank,
  createdAt: categories.createdAt
};
async function listCategories() {
  const db = getDb();
  if (!db) {
    return [
      { name: "Phones", slug: "phones", isComingSoon: false, priorityRank: 100, deliveryScope: "nationwide" },
      { name: "Laptops", slug: "laptops", isComingSoon: false, priorityRank: 95, deliveryScope: "nationwide" },
      { name: "TVs", slug: "tvs", isComingSoon: false, priorityRank: 90, deliveryScope: "local" },
      {
        name: "Bikes & Scooters",
        slug: "bikes-and-scooters",
        isComingSoon: false,
        priorityRank: 85,
        deliveryScope: "local"
      }
    ];
  }
  const { result: rows, fromColumn } = await tryDeliveryScopeQuery(
    (includeDs) => includeDs ? db.select().from(categories).orderBy(desc(categories.priorityRank)) : db.select(categoryColumnsNoScope).from(categories).orderBy(desc(categories.priorityRank))
  );
  return rows.map((r) => ({
    ...r,
    deliveryScope: fromColumn && "deliveryScope" in r && r.deliveryScope != null ? r.deliveryScope : inferDeliveryScopeFromCategorySlug(r.slug)
  }));
}

// server/api/chat.ts
import { and, asc, desc as desc2, eq as eq2, inArray } from "drizzle-orm";
function conciergeEmail() {
  return (process.env.REFURBICO_CONCIERGE_EMAIL ?? "concierge@refurbico.dev").trim().toLowerCase();
}
async function findConversationWithParticipants(db, listingId, channel, requiredUserIds) {
  const convRows = await db.select({ id: conversations.id }).from(conversations).where(and(eq2(conversations.listingId, listingId), eq2(conversations.channel, channel)));
  for (const row of convRows) {
    const parts = await db.select({ userId: conversationParticipants.userId }).from(conversationParticipants).where(eq2(conversationParticipants.conversationId, row.id));
    const set = new Set(parts.map((p) => p.userId));
    if (set.size !== requiredUserIds.length) continue;
    if (requiredUserIds.every((id) => set.has(id))) return row.id;
  }
  return null;
}
async function createOrGetConversation({
  listingSlug,
  buyerId,
  channel = "direct"
}) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const listingRows = await db.select({
    id: listings.id,
    sellerId: listings.sellerId,
    saleMode: listings.saleMode,
    verificationStatus: listings.verificationStatus
  }).from(listings).where(eq2(listings.slug, listingSlug)).limit(1);
  const listing = listingRows[0];
  if (!listing) return { error: "listing_not_found" };
  if (buyerId === listing.sellerId) return { error: "cannot_chat_self" };
  const assuredEligible = (listing.saleMode === "assured" || listing.saleMode === "both") && listing.verificationStatus === "assured_eligible";
  if (channel === "assured") {
    if (!assuredEligible) return { error: "assured_chat_unavailable" };
    const concRows = await db.select({ id: users.id }).from(users).where(eq2(users.email, conciergeEmail())).limit(1);
    const conciergeId = concRows[0]?.id;
    if (!conciergeId) return { error: "concierge_not_configured" };
    const required2 = [buyerId, listing.sellerId, conciergeId].sort();
    const existingId = await findConversationWithParticipants(db, listing.id, "assured", required2);
    if (existingId) return { data: { id: existingId, listingId: listing.id, channel: "assured" } };
    const convRows2 = await db.insert(conversations).values({ listingId: listing.id, channel: "assured" }).returning({ id: conversations.id });
    const conversationId2 = convRows2[0].id;
    await db.insert(conversationParticipants).values([
      { conversationId: conversationId2, userId: buyerId },
      { conversationId: conversationId2, userId: listing.sellerId },
      { conversationId: conversationId2, userId: conciergeId }
    ]);
    return { data: { id: conversationId2, listingId: listing.id, channel: "assured" } };
  }
  const required = [buyerId, listing.sellerId].sort();
  const existingDirect = await findConversationWithParticipants(db, listing.id, "direct", required);
  if (existingDirect) return { data: { id: existingDirect, listingId: listing.id, channel: "direct" } };
  const convRows = await db.insert(conversations).values({ listingId: listing.id, channel: "direct" }).returning({ id: conversations.id });
  const conversationId = convRows[0].id;
  await db.insert(conversationParticipants).values([
    { conversationId, userId: buyerId },
    { conversationId, userId: listing.sellerId }
  ]);
  return { data: { id: conversationId, listingId: listing.id, channel: "direct" } };
}
async function listMessages({
  conversationId,
  viewerUserId
}) {
  const dbPrimary = getDb();
  if (!dbPrimary) return { data: [], meta: { source: "no_db" } };
  const part = await dbPrimary.select({ ok: conversationParticipants.userId }).from(conversationParticipants).where(
    and(eq2(conversationParticipants.conversationId, conversationId), eq2(conversationParticipants.userId, viewerUserId))
  ).limit(1);
  if (!part[0]) return { error: "forbidden" };
  const db = getDbRead() ?? dbPrimary;
  const rows = await db.select({
    id: messages.id,
    body: messages.body,
    createdAt: messages.createdAt,
    senderId: messages.senderId
  }).from(messages).where(eq2(messages.conversationId, conversationId)).orderBy(asc(messages.createdAt)).limit(100);
  return { data: rows, meta: { source: "db", count: rows.length } };
}
async function sendMessage({
  conversationId,
  senderId,
  body
}) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const clean = body.trim();
  if (!clean) return { error: "empty_body" };
  const part = await db.select({ ok: conversationParticipants.userId }).from(conversationParticipants).where(and(eq2(conversationParticipants.conversationId, conversationId), eq2(conversationParticipants.userId, senderId))).limit(1);
  if (!part[0]) return { error: "not_participant" };
  const rows = await db.insert(messages).values({ conversationId, senderId, body: clean }).returning({ id: messages.id, createdAt: messages.createdAt });
  return { data: { id: rows[0].id, createdAt: rows[0].createdAt } };
}
async function listConversationsForUser(userId) {
  const db = getDbRead() ?? getDb();
  if (!db) return { data: [], meta: { source: "no_db" } };
  const convIds = await db.select({ conversationId: conversationParticipants.conversationId }).from(conversationParticipants).where(eq2(conversationParticipants.userId, userId));
  const ids = convIds.map((r) => r.conversationId);
  if (!ids.length) return { data: [], meta: { count: 0 } };
  const simple = await db.select({
    id: conversations.id,
    listingId: conversations.listingId,
    channel: conversations.channel,
    listingTitle: listings.title,
    listingSlug: listings.slug,
    createdAt: conversations.createdAt
  }).from(conversations).innerJoin(listings, eq2(listings.id, conversations.listingId)).where(inArray(conversations.id, ids)).orderBy(desc2(conversations.createdAt)).limit(50);
  return { data: simple, meta: { count: simple.length, source: "db" } };
}

// server/api/createListing.ts
import { eq as eq3 } from "drizzle-orm";
import { randomBytes } from "node:crypto";
function slugify(input) {
  return input.trim().toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
}
function makeListingSlug(title) {
  return `${slugify(title)}-${randomBytes(3).toString("hex")}`;
}
var CONDITION = ["refurbished", "open_box", "like_new", "good", "fair", "parts"];
async function createListing(input) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const title = input.title.trim();
  if (title.length < 4) return { error: "title_too_short" };
  if (!CONDITION.includes(input.conditionGrade)) return { error: "bad_condition" };
  const price = Math.floor(Number(input.price));
  if (!Number.isFinite(price) || price <= 0) return { error: "bad_price" };
  const categorySlug = input.categorySlug.trim();
  const catRows = await db.select({ id: categories.id }).from(categories).where(eq3(categories.slug, categorySlug)).limit(1);
  const cat = catRows[0];
  if (!cat) return { error: "bad_category" };
  const city = input.city.trim();
  const state = input.state.trim();
  if (!city || !state) return { error: "missing_location" };
  const modes = ["direct", "assured", "both"];
  if (!modes.includes(input.saleMode)) return { error: "bad_sale_mode" };
  const slug = makeListingSlug(title);
  try {
    const rows = await db.insert(listings).values({
      sellerId: input.sellerId,
      title,
      slug,
      description: input.description.trim(),
      categoryId: cat.id,
      conditionGrade: input.conditionGrade,
      price,
      negotiable: input.negotiable,
      city,
      state,
      pincode: input.pincode?.trim() || void 0,
      saleMode: input.saleMode,
      warrantyAvailable: input.warrantyAvailable,
      invoiceAvailable: input.invoiceAvailable,
      accessoriesIncluded: input.accessoriesIncluded.trim(),
      defects: input.defects.trim(),
      status: "active",
      verificationStatus: "unverified"
    }).returning({ id: listings.id, slug: listings.slug });
    const roleRow = await db.select({ role: users.role }).from(users).where(eq3(users.id, input.sellerId)).limit(1);
    if (roleRow[0]?.role === "buyer") {
      await db.update(users).set({ role: "seller" }).where(eq3(users.id, input.sellerId));
    }
    return { data: rows[0] };
  } catch {
    return { error: "create_failed" };
  }
}

// server/api/listing.ts
import { asc as asc2, eq as eq4 } from "drizzle-orm";
async function getListingBySlug({ slug }) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const { result: rowsRaw, fromColumn } = await tryDeliveryScopeQuery(
    (includeDs) => db.select({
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
    }).from(listings).innerJoin(categories, eq4(categories.id, listings.categoryId)).innerJoin(users, eq4(users.id, listings.sellerId)).leftJoin(userProfiles, eq4(userProfiles.userId, users.id)).where(eq4(listings.slug, slug)).limit(1)
  );
  const rows = rowsRaw.map((r) => ({
    ...r,
    category: normalizeCategoryDeliveryScope(r.category, fromColumn)
  }));
  const row = rows[0];
  if (!row) return { error: "listing_not_found" };
  const imgs = await db.select({ url: listingImages.url, sortOrder: listingImages.sortOrder }).from(listingImages).where(eq4(listingImages.listingId, row.id)).orderBy(asc2(listingImages.sortOrder), asc2(listingImages.url)).limit(12);
  return {
    data: {
      ...row,
      imageUrl: imgs[0]?.url ?? null,
      images: imgs.map((i) => i.url)
    }
  };
}

// server/api/listings.ts
import { and as and2, asc as asc3, desc as desc3, eq as eq5, ilike, inArray as inArray2, or, sql as sql2 } from "drizzle-orm";
var ASSURED_CITIES = ["pune", "mumbai"];
async function listListings(query) {
  const db = getDb();
  if (!db) return { data: [], meta: { source: "no_db" } };
  const q = query.q?.trim();
  const city = query.city?.trim();
  const categorySlug = query.category?.trim();
  const catRows = categorySlug ? await db.select({ id: categories.id }).from(categories).where(eq5(categories.slug, categorySlug)) : [];
  const categoryIds = catRows.map((r) => r.id);
  const where = and2(
    or(eq5(listings.status, "active"), eq5(listings.status, "reserved")),
    q ? ilike(listings.title, `%${q}%`) : void 0,
    city ? ilike(listings.city, `%${city}%`) : void 0,
    query.condition ? eq5(listings.conditionGrade, query.condition) : void 0,
    query.sellerType ? eq5(users.sellerType, query.sellerType) : void 0,
    query.verified ? eq5(users.sellerVerificationStatus, query.verified === "1" ? "verified" : "unverified") : void 0,
    query.assured ? and2(
      eq5(listings.verificationStatus, query.assured === "1" ? "assured_eligible" : "unverified"),
      query.assured === "1" ? sql2`lower(${listings.city}) in (${sql2.join(
        ASSURED_CITIES.map((c) => sql2`${c}`),
        sql2`, `
      )})` : void 0
    ) : void 0,
    categoryIds.length ? inArray2(listings.categoryId, categoryIds) : void 0
  );
  const orderBy = query.sort === "price_asc" ? asc3(listings.price) : query.sort === "price_desc" ? desc3(listings.price) : desc3(listings.createdAt);
  const { result: rowsRaw, fromColumn } = await tryDeliveryScopeQuery(
    (includeDs) => db.select({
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
    }).from(listings).innerJoin(categories, eq5(categories.id, listings.categoryId)).innerJoin(users, eq5(users.id, listings.sellerId)).leftJoin(userProfiles, eq5(userProfiles.userId, users.id)).where(where).orderBy(orderBy).limit(40)
  );
  const rows = rowsRaw.map((r) => ({
    ...r,
    category: normalizeCategoryDeliveryScope(r.category, fromColumn)
  }));
  const ids = rows.map((r) => r.id);
  const images = ids.length === 0 ? [] : await db.select({
    listingId: listingImages.listingId,
    url: listingImages.url,
    sortOrder: listingImages.sortOrder
  }).from(listingImages).where(inArray2(listingImages.listingId, ids)).orderBy(asc3(listingImages.listingId), asc3(listingImages.sortOrder));
  const coverByListingId = /* @__PURE__ */ new Map();
  for (const img of images) {
    if (!coverByListingId.has(img.listingId)) coverByListingId.set(img.listingId, img.url);
  }
  const withImages = rows.map((r) => ({
    ...r,
    imageUrl: coverByListingId.get(r.id) ?? null
  }));
  return { data: withImages, meta: { source: "db", count: withImages.length } };
}
async function listListingsForUser(userId) {
  const db = getDb();
  if (!db) return { data: [], meta: { source: "no_db" } };
  const { result: rowsRaw, fromColumn } = await tryDeliveryScopeQuery(
    (includeDs) => db.select({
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
    }).from(listings).innerJoin(categories, eq5(categories.id, listings.categoryId)).where(eq5(listings.sellerId, userId)).orderBy(desc3(listings.createdAt)).limit(80)
  );
  const rows = rowsRaw.map((r) => ({
    ...r,
    category: normalizeCategoryDeliveryScope(r.category, fromColumn)
  }));
  const ids = rows.map((r) => r.id);
  const images = ids.length === 0 ? [] : await db.select({
    listingId: listingImages.listingId,
    url: listingImages.url,
    sortOrder: listingImages.sortOrder
  }).from(listingImages).where(inArray2(listingImages.listingId, ids)).orderBy(asc3(listingImages.listingId), asc3(listingImages.sortOrder));
  const coverByListingId = /* @__PURE__ */ new Map();
  for (const img of images) {
    if (!coverByListingId.has(img.listingId)) coverByListingId.set(img.listingId, img.url);
  }
  const withImages = rows.map((r) => ({
    ...r,
    imageUrl: coverByListingId.get(r.id) ?? null
  }));
  return { data: withImages, meta: { source: "db", count: withImages.length } };
}

// server/api/offers.ts
import { and as and3, asc as asc4, eq as eq6, sql as sql3 } from "drizzle-orm";
async function listOffersByListingSlug({ listingSlug }) {
  const db = getDb();
  if (!db) return { data: [], meta: { source: "no_db" } };
  const listingRows = await db.select({ id: listings.id }).from(listings).where(eq6(listings.slug, listingSlug)).limit(1);
  const listing = listingRows[0];
  if (!listing) return { error: "listing_not_found" };
  const rows = await db.select({
    id: offers.id,
    type: offers.type,
    amount: offers.amount,
    status: offers.status,
    note: offers.note,
    createdAt: offers.createdAt,
    buyerId: offers.buyerId,
    sellerId: offers.sellerId
  }).from(offers).where(eq6(offers.listingId, listing.id)).orderBy(asc4(offers.createdAt)).limit(100);
  return { data: rows, meta: { source: "db", count: rows.length } };
}
async function placeOffer({
  listingSlug,
  buyerId,
  type,
  amount,
  note
}) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  const listingRows = await db.select({ id: listings.id, sellerId: listings.sellerId, status: listings.status }).from(listings).where(eq6(listings.slug, listingSlug)).limit(1);
  const listing = listingRows[0];
  if (!listing) return { error: "listing_not_found" };
  if (listing.status !== "active") return { error: "listing_not_available" };
  if (buyerId === listing.sellerId) return { error: "self_offer_not_allowed" };
  const amt = Math.floor(Number(amount));
  if (!Number.isFinite(amt) || amt <= 0) return { error: "invalid_amount" };
  const rows = await db.insert(offers).values({
    listingId: listing.id,
    buyerId,
    sellerId: listing.sellerId,
    type,
    amount: amt,
    status: "placed",
    note: (note ?? "").slice(0, 400)
  }).returning({ id: offers.id, createdAt: offers.createdAt });
  return { data: rows[0] };
}
async function decideOffer({
  offerId,
  sellerId,
  decision
}) {
  const db = getDb();
  if (!db) return { error: "no_db" };
  return await db.transaction(async (tx) => {
    const row = await tx.select({ id: offers.id, sellerId: offers.sellerId, status: offers.status, listingId: offers.listingId }).from(offers).where(eq6(offers.id, offerId)).limit(1);
    const offer = row[0];
    if (!offer) return { error: "offer_not_found" };
    if (offer.sellerId !== sellerId) return { error: "not_seller" };
    if (offer.status !== "placed") return { error: "not_placeable_state" };
    if (decision === "reject") {
      const updated = await tx.update(offers).set({ status: "rejected" }).where(and3(eq6(offers.id, offerId), eq6(offers.status, "placed"))).returning({ id: offers.id, status: offers.status, updatedAt: offers.updatedAt });
      if (!updated[0]) return { error: "conflict" };
      return { data: updated[0] };
    }
    const accepted = await tx.update(offers).set({ status: "accepted" }).where(and3(eq6(offers.id, offerId), eq6(offers.status, "placed"))).returning({ id: offers.id, status: offers.status, updatedAt: offers.updatedAt });
    if (!accepted[0]) return { error: "conflict" };
    await tx.update(offers).set({ status: "rejected" }).where(and3(eq6(offers.listingId, offer.listingId), eq6(offers.status, "placed"), sql3`${offers.id} <> ${offerId}`));
    await tx.update(listings).set({ status: "reserved" }).where(eq6(listings.id, offer.listingId));
    return { data: accepted[0] };
  });
}

// server/api/session.ts
import { parse, serialize } from "cookie";
import jwt from "jsonwebtoken";
var SESSION_COOKIE = "refurbico_session";
function secret() {
  return process.env.JWT_ACCESS_SECRET ?? "change-me-access";
}
function signSessionToken(userId) {
  return jwt.sign({ sub: userId }, secret(), { expiresIn: "7d" });
}
function verifySessionToken(token) {
  try {
    return jwt.verify(token, secret());
  } catch {
    return null;
  }
}
function getSessionUserId(req) {
  const raw = req.headers.cookie;
  if (!raw) return null;
  const cookies = parse(raw);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const v = verifySessionToken(token);
  return v?.sub ?? null;
}
function setSessionCookie(res, token) {
  res.setHeader(
    "Set-Cookie",
    serialize(SESSION_COOKIE, token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7
    })
  );
}
function clearSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    serialize(SESSION_COOKIE, "", {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 0
    })
  );
}

// server/index.ts
var port = Number.parseInt(process.env.PORT ?? "3000", 10);
var hostname = process.env.HOSTNAME ?? "0.0.0.0";
var isDev = process.env.NODE_ENV !== "production";
var app = next({ dev: isDev, hostname, port, dir: "./app" });
var handle = app.getRequestHandler();
await app.prepare();
var server = express();
server.disable("x-powered-by");
server.use(express.json({ limit: "2mb" }));
server.get("/health", (_req, res) => res.json({ ok: true }));
server.post("/api/v1/auth/register", async (req, res) => {
  const { email, password, name } = req.body ?? {};
  const out = await createUserWithWallet({ email: email ?? "", password: password ?? "", name });
  if ("error" in out) return res.status(400).json(out);
  const token = signSessionToken(out.data.id);
  setSessionCookie(res, token);
  res.json({ data: { id: out.data.id, email: out.data.email } });
});
server.post("/api/v1/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const out = await verifyLogin(email ?? "", password ?? "");
  if ("error" in out) return res.status(401).json(out);
  const token = signSessionToken(out.data.id);
  setSessionCookie(res, token);
  res.json({ data: { id: out.data.id, email: out.data.email } });
});
server.post("/api/v1/auth/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});
server.get("/api/v1/me", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await getUserProfile(uid);
  if ("error" in out) return res.status(404).json(out);
  res.json({
    data: {
      id: out.data.id,
      email: out.data.email,
      phone: out.data.phone,
      role: out.data.role,
      sellerType: out.data.sellerType,
      sellerVerificationStatus: out.data.sellerVerificationStatus,
      name: out.data.name,
      city: out.data.city,
      state: out.data.state,
      avatarUrl: out.data.avatarUrl
    }
  });
});
server.patch("/api/v1/me/profile", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const body = req.body ?? {};
  const out = await updateUserProfile(uid, {
    name: body.name === void 0 ? void 0 : body.name,
    city: body.city === void 0 ? void 0 : body.city,
    state: body.state === void 0 ? void 0 : body.state,
    avatarUrl: body.avatarUrl === void 0 ? void 0 : body.avatarUrl,
    phone: body.phone === void 0 ? void 0 : body.phone
  });
  if ("error" in out) return res.status(400).json(out);
  res.json({
    data: {
      id: out.data.id,
      email: out.data.email,
      phone: out.data.phone,
      role: out.data.role,
      sellerType: out.data.sellerType,
      sellerVerificationStatus: out.data.sellerVerificationStatus,
      name: out.data.name,
      city: out.data.city,
      state: out.data.state,
      avatarUrl: out.data.avatarUrl
    }
  });
});
server.get("/api/v1/wallet", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await getWallet(uid);
  if ("error" in out) return res.status(400).json(out);
  res.json({ data: out.data });
});
server.get("/api/v1", (_req, res) => res.json({ name: "Refurbico API", version: "v1" }));
server.get("/api/v1/categories", async (_req, res) => {
  const rows = await listCategories();
  res.json({ data: rows });
});
server.get("/api/v1/listings", async (req, res) => {
  const rows = await listListings(req.query);
  res.json(rows);
});
server.get("/api/v1/listings/:slug", async (req, res) => {
  const out = await getListingBySlug({ slug: req.params.slug });
  if ("error" in out) return res.status(404).json(out);
  res.json(out);
});
server.get("/api/v1/me/listings", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await listListingsForUser(uid);
  res.json(out);
});
server.post("/api/v1/listings", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const b = req.body ?? {};
  const out = await createListing({
    sellerId: uid,
    title: String(b.title ?? ""),
    description: String(b.description ?? ""),
    categorySlug: String(b.categorySlug ?? ""),
    conditionGrade: String(b.conditionGrade ?? "good"),
    price: Number(b.price),
    negotiable: Boolean(b.negotiable),
    city: String(b.city ?? ""),
    state: String(b.state ?? ""),
    pincode: b.pincode != null && b.pincode !== "" ? String(b.pincode) : void 0,
    saleMode: b.saleMode ?? "both",
    warrantyAvailable: Boolean(b.warrantyAvailable),
    invoiceAvailable: Boolean(b.invoiceAvailable),
    accessoriesIncluded: String(b.accessoriesIncluded ?? ""),
    defects: String(b.defects ?? "")
  });
  if ("error" in out) return res.status(400).json(out);
  res.status(201).json(out);
});
server.get("/api/v1/config", (_req, res) => {
  res.json({
    assuredCity: process.env.REFURBICO_ASSURED_CITY ?? "Pune",
    payments: { directChat: true, onPlatform: true }
  });
});
server.get("/api/v1/conversations", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await listConversationsForUser(uid);
  res.json(out);
});
server.post("/api/v1/conversations", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const { listingSlug, channel } = req.body ?? {};
  if (!listingSlug) return res.status(400).json({ error: "missing_fields" });
  const ch = channel === "assured" ? "assured" : "direct";
  const out = await createOrGetConversation({ listingSlug, buyerId: uid, channel: ch });
  if ("error" in out) {
    const e = out.error;
    if (e === "listing_not_found") return res.status(404).json(out);
    if (e === "cannot_chat_self") return res.status(400).json(out);
    if (e === "assured_chat_unavailable") return res.status(403).json(out);
    if (e === "concierge_not_configured") return res.status(503).json(out);
    return res.status(400).json(out);
  }
  res.json(out);
});
server.get("/api/v1/conversations/:id/messages", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const out = await listMessages({ conversationId: req.params.id, viewerUserId: uid });
  if ("error" in out) return res.status(403).json(out);
  res.json(out);
});
server.post("/api/v1/conversations/:id/messages", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const { body } = req.body ?? {};
  if (!body) return res.status(400).json({ error: "missing_fields" });
  const out = await sendMessage({ conversationId: req.params.id, senderId: uid, body });
  if ("error" in out) return res.status(400).json(out);
  res.json(out);
});
server.get("/api/v1/listings/:slug/offers", async (req, res) => {
  const out = await listOffersByListingSlug({ listingSlug: req.params.slug });
  if ("error" in out) return res.status(404).json(out);
  res.json(out);
});
server.post("/api/v1/listings/:slug/offers", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const { type, amount, note } = req.body ?? {};
  if (!type || !amount) return res.status(400).json({ error: "missing_fields" });
  const out = await placeOffer({ listingSlug: req.params.slug, buyerId: uid, type, amount, note });
  if ("error" in out) return res.status(400).json(out);
  res.json(out);
});
server.post("/api/v1/offers/:id/decision", async (req, res) => {
  const uid = getSessionUserId(req);
  if (!uid) return res.status(401).json({ error: "unauthorized" });
  const { decision } = req.body ?? {};
  if (!decision) return res.status(400).json({ error: "missing_fields" });
  const out = await decideOffer({ offerId: req.params.id, sellerId: uid, decision });
  if ("error" in out) return res.status(400).json(out);
  res.json(out);
});
server.all(/.*/, (req, res) => handle(req, res));
server.listen(port, hostname, () => {
  console.log(`[refurbico] listening on http://${hostname}:${port} (dev=${isDev})`);
});
