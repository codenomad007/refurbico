import { desc } from "drizzle-orm";
import { getDb } from "../db/conn";
import { categories } from "../db/schema";
import {
  inferDeliveryScopeFromCategorySlug,
  tryDeliveryScopeQuery
} from "./deliveryScopeSupport";

const categoryColumnsNoScope = {
  id: categories.id,
  name: categories.name,
  slug: categories.slug,
  parentId: categories.parentId,
  isActive: categories.isActive,
  isComingSoon: categories.isComingSoon,
  priorityRank: categories.priorityRank,
  createdAt: categories.createdAt
};

export async function listCategories() {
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
    ] as any;
  }

  const { result: rows, fromColumn } = await tryDeliveryScopeQuery((includeDs) =>
    includeDs
      ? db.select().from(categories).orderBy(desc(categories.priorityRank))
      : db.select(categoryColumnsNoScope).from(categories).orderBy(desc(categories.priorityRank))
  );

  return rows.map((r) => ({
    ...r,
    deliveryScope:
      fromColumn && "deliveryScope" in r && r.deliveryScope != null
        ? r.deliveryScope
        : inferDeliveryScopeFromCategorySlug(r.slug)
  }));
}

