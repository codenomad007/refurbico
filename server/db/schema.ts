import { sql } from "drizzle-orm";
import {
  AnyPgColumn,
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

export const userRoleEnum = pgEnum("user_role", ["buyer", "seller", "refurbisher", "admin", "ops"]);

export const sellerTypeEnum = pgEnum("seller_type", ["individual", "pro"]);
export const sellerVerificationEnum = pgEnum("seller_verification_status", [
  "unverified",
  "pending",
  "verified",
  "rejected"
]);

export const saleModeEnum = pgEnum("sale_mode", ["direct", "assured"]);

export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "pending_review",
  "active",
  "reserved",
  "sold",
  "blocked",
  "expired"
]);

export const listingVerificationEnum = pgEnum("listing_verification_status", [
  "unverified",
  "pending_review",
  "assured_eligible",
  "inspected_verified",
  "blocked"
]);

export const conditionGradeEnum = pgEnum("condition_grade", [
  "refurbished",
  "open_box",
  "like_new",
  "good",
  "fair",
  "parts"
]);

export const conversationChannelEnum = pgEnum("conversation_channel", ["direct", "assured"]);

export const deliveryScopeEnum = pgEnum("delivery_scope", ["local", "nationwide"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 320 }).notNull().unique(),
    phone: varchar("phone", { length: 32 }),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull().default("buyer"),
    sellerType: sellerTypeEnum("seller_type").notNull().default("individual"),
    sellerVerificationStatus: sellerVerificationEnum("seller_verification_status")
      .notNull()
      .default("unverified"),
    ratingAvg: integer("rating_avg").notNull().default(0), // store as 0-500 for 0.00..5.00 (x100)
    ratingCount: integer("rating_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("users_role_idx").on(t.role)]
);

export const userProfiles = pgTable("user_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  city: text("city"),
  state: text("state"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => sql`now()`)
});

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, { onDelete: "set null" }),
    deliveryScope: deliveryScopeEnum("delivery_scope").notNull().default("local"),
    isActive: boolean("is_active").notNull().default(true),
    isComingSoon: boolean("is_coming_soon").notNull().default(false),
    priorityRank: integer("priority_rank").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("categories_parent_idx").on(t.parentId)]
);

export const brands = pgTable(
  "brands",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("brands_slug_idx").on(t.slug)]
);

export const listings = pgTable(
  "listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: varchar("slug", { length: 220 }).notNull().unique(),
    description: text("description").notNull().default(""),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
    conditionGrade: conditionGradeEnum("condition_grade").notNull(),
    price: integer("price").notNull(),
    negotiable: boolean("negotiable").notNull().default(true),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: varchar("pincode", { length: 12 }),
    saleMode: saleModeEnum("sale_mode").notNull().default("direct"),
    warrantyAvailable: boolean("warranty_available").notNull().default(false),
    invoiceAvailable: boolean("invoice_available").notNull().default(false),
    accessoriesIncluded: text("accessories_included").notNull().default(""),
    defects: text("defects").notNull().default(""),
    status: listingStatusEnum("status").notNull().default("pending_review"),
    verificationStatus: listingVerificationEnum("verification_status").notNull().default("unverified"),
    /** When set on non-direct listings: bids accepted until this instant; UI shows “sold to highest bidder” moment. */
    bidEndsAt: timestamp("bid_ends_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => sql`now()`)
  },
  (t) => [
    index("listings_category_idx").on(t.categoryId),
    index("listings_seller_idx").on(t.sellerId),
    index("listings_city_idx").on(t.city),
    index("listings_status_idx").on(t.status)
  ]
);

export const listingImages = pgTable(
  "listing_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    sortOrder: integer("sort_order").notNull().default(0)
  },
  (t) => [index("listing_images_listing_idx").on(t.listingId)]
);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  buyerId: uuid("buyer_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  sellerId: uuid("seller_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  mode: saleModeEnum("mode").notNull().default("assured"),
  status: text("status").notNull().default("initiated"),
  subtotal: integer("subtotal").notNull().default(0),
  fees: integer("fees").notNull().default(0),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  total: integer("total").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const orderItems = pgTable(
  "order_items",
  {
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "restrict" }),
    priceSnapshot: integer("price_snapshot").notNull(),
    titleSnapshot: text("title_snapshot").notNull(),
    conditionSnapshot: conditionGradeEnum("condition_snapshot").notNull()
  },
  (t) => [primaryKey({ columns: [t.orderId, t.listingId] })]
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    reviewerId: uuid("reviewer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    revieweeId: uuid("reviewee_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    rating: integer("rating").notNull(), // 1..5
    comment: text("comment").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("reviews_reviewee_idx").on(t.revieweeId)]
);

export const inspectionRequests = pgTable("inspection_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  listingId: uuid("listing_id")
    .notNull()
    .references(() => listings.id, { onDelete: "restrict" }),
  sellerId: uuid("seller_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  status: text("status").notNull().default("requested"),
  city: text("city").notNull(),
  assignedProviderType: text("assigned_provider_type").notNull().default("partner"), // partner|in_house
  assignedProviderId: text("assigned_provider_id"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const inspectionReports = pgTable("inspection_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  inspectionRequestId: uuid("inspection_request_id")
    .notNull()
    .references(() => inspectionRequests.id, { onDelete: "cascade" }),
  result: text("result").notNull().default("pending"), // pass|fail|mismatch|pending
  summary: text("summary").notNull().default(""),
  scoresJson: jsonb("scores_json").notNull().default({}),
  photosJson: jsonb("photos_json").notNull().default([]),
  serialsJson: jsonb("serials_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

// OLX-style chat (MVP) — `direct` = buyer↔seller; `assured` = buyer + seller + concierge
export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id").references(() => listings.id, { onDelete: "cascade" }),
    channel: conversationChannelEnum("channel").notNull().default("direct"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("conversations_listing_channel_idx").on(t.listingId, t.channel)]
);

export const conversationParticipants = pgTable(
  "conversation_participants",
  {
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    primaryKey({ columns: [t.conversationId, t.userId] }),
    index("conversation_participants_user_idx").on(t.userId)
  ]
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId)]
);

// eBay-style bidding / offers (MVP)
export const offerTypeEnum = pgEnum("offer_type", ["bid", "offer"]);
export const offerStatusEnum = pgEnum("offer_status", ["placed", "accepted", "rejected", "withdrawn"]);

export const offers = pgTable(
  "offers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    buyerId: uuid("buyer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    type: offerTypeEnum("type").notNull().default("offer"),
    amount: integer("amount").notNull(),
    status: offerStatusEnum("status").notNull().default("placed"),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => sql`now()`)
  },
  (t) => [
    index("offers_listing_idx").on(t.listingId),
    index("offers_seller_idx").on(t.sellerId),
    index("offers_buyer_idx").on(t.buyerId),
    index("offers_status_idx").on(t.status)
  ]
);

// Wallet (balance in paise; INR * 100)
export const wallets = pgTable("wallets", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  balancePaise: integer("balance_paise").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => sql`now()`)
});

export const walletTxnTypeEnum = pgEnum("wallet_txn_type", ["credit", "debit", "hold", "release"]);

export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amountPaise: integer("amount_paise").notNull(),
    type: walletTxnTypeEnum("type").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("wallet_txns_user_idx").on(t.userId)]
);

