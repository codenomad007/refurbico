import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { getDb } from "../db/conn";
import { categories, listings, users } from "../db/schema";

function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function makeListingSlug(title: string) {
  return `${slugify(title)}-${randomBytes(3).toString("hex")}`;
}

const CONDITION = ["refurbished", "open_box", "like_new", "good", "fair", "parts"] as const;

export async function createListing(input: {
  sellerId: string;
  title: string;
  description: string;
  categorySlug: string;
  conditionGrade: string;
  price: number;
  negotiable: boolean;
  city: string;
  state: string;
  pincode?: string;
  saleMode: "direct" | "assured";
  warrantyAvailable: boolean;
  invoiceAvailable: boolean;
  accessoriesIncluded: string;
  defects: string;
}) {
  const db = getDb();
  if (!db) return { error: "no_db" as const };

  const title = input.title.trim();
  if (title.length < 4) return { error: "title_too_short" as const };

  if (!CONDITION.includes(input.conditionGrade as any)) return { error: "bad_condition" as const };

  const price = Math.floor(Number(input.price));
  if (!Number.isFinite(price) || price <= 0) return { error: "bad_price" as const };

  const categorySlug = input.categorySlug.trim();
  const catRows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.slug, categorySlug))
    .limit(1);
  const cat = catRows[0];
  if (!cat) return { error: "bad_category" as const };

  const city = input.city.trim();
  const state = input.state.trim();
  if (!city || !state) return { error: "missing_location" as const };

  const modes = ["direct", "assured"] as const;
  if (!modes.includes(input.saleMode as any)) return { error: "bad_sale_mode" as const };

  const slug = makeListingSlug(title);

  const bidEndsAt =
    input.saleMode === "direct" ? null : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  try {
    const rows = await db
      .insert(listings)
      .values({
        sellerId: input.sellerId,
        title,
        slug,
        description: input.description.trim(),
        categoryId: cat.id,
        conditionGrade: input.conditionGrade as any,
        price,
        negotiable: input.negotiable,
        city,
        state,
        pincode: input.pincode?.trim() || undefined,
        saleMode: input.saleMode,
        warrantyAvailable: input.warrantyAvailable,
        invoiceAvailable: input.invoiceAvailable,
        accessoriesIncluded: input.accessoriesIncluded.trim(),
        defects: input.defects.trim(),
        status: "active",
        verificationStatus: "unverified",
        bidEndsAt
      })
      .returning({ id: listings.id, slug: listings.slug });

    const roleRow = await db.select({ role: users.role }).from(users).where(eq(users.id, input.sellerId)).limit(1);
    if (roleRow[0]?.role === "buyer") {
      await db.update(users).set({ role: "seller" }).where(eq(users.id, input.sellerId));
    }

    return { data: rows[0]! };
  } catch {
    return { error: "create_failed" as const };
  }
}
