import { categories } from "../db/schema";

/** When DB has no `categories.delivery_scope` yet, match MVP rules by slug. */
export function inferDeliveryScopeFromCategorySlug(slug: string): "local" | "nationwide" {
  const s = slug.trim().toLowerCase();
  if (s === "phones" || s === "laptops") return "nationwide";
  return "local";
}

export function isMissingDeliveryScopeColumn(err: unknown): boolean {
  const e = err as { cause?: { code?: string; message?: string }; message?: string };
  const code = e?.cause?.code ?? (err as { code?: string }).code;
  const msg = `${e?.cause?.message ?? ""} ${e?.message ?? ""} ${err}`.toLowerCase();
  return code === "42703" || msg.includes("delivery_scope");
}

let deliveryScopeColumnOk: boolean | null = null;
let deliveryScopeRetryAfterMs = 0;

export function categorySelectShape(includeDeliveryScope: boolean) {
  const base = {
    id: categories.id,
    name: categories.name,
    slug: categories.slug
  };
  return includeDeliveryScope
    ? { ...base, deliveryScope: categories.deliveryScope }
    : base;
}

/** Runs `run(true)` first; on missing `delivery_scope` column, retries `run(false)` with a short negative cache. */
export async function tryDeliveryScopeQuery<T>(run: (includeDeliveryScope: boolean) => Promise<T>): Promise<{
  result: T;
  fromColumn: boolean;
}> {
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
    deliveryScopeRetryAfterMs = Date.now() + 60_000;
    return { result: await run(false), fromColumn: false };
  }
}

type CatSlug = { slug: string };
export function normalizeCategoryDeliveryScope<C extends CatSlug>(
  category: C,
  fromColumn: boolean
): C & { deliveryScope: "local" | "nationwide" } {
  const ds =
    fromColumn && "deliveryScope" in category && category.deliveryScope != null
      ? (category as C & { deliveryScope: "local" | "nationwide" }).deliveryScope
      : inferDeliveryScopeFromCategorySlug(category.slug);
  return { ...category, deliveryScope: ds };
}
