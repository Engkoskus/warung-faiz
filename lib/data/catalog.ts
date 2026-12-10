import { cache } from "react";
import { getSql } from "@/lib/db";
import type {
  Category,
  Product,
  ProductKind,
  ProductVariant,
  StoreSettings,
} from "@/lib/types";
import { isPrintRateTiers } from "@/lib/printing/pricing";

type Row = Record<string, unknown>;

function parseJson<T>(value: unknown, fallback: T): T {
  if (value && typeof value === "object") return value as T;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function variantFromRow(row: Row): ProductVariant {
  const rawPrintingPrices = parseJson<unknown>(row.printingPrices, null);
  return {
    id: String(row.id),
    productId: String(row.productId),
    name: String(row.name),
    variantType: String(row.variantType ?? "Varian"),
    priceDelta: Number(row.priceDelta ?? 0),
    printingPrices: isPrintRateTiers(rawPrintingPrices)
      ? rawPrintingPrices
      : null,
    stock: Number(row.stock ?? 0),
    sku: (row.sku as string | null) ?? null,
    isActive: Boolean(row.isActive),
    sortOrder: Number(row.sortOrder ?? 0),
    createdAt: String(row.createdAt ?? ""),
    updatedAt: String(row.updatedAt ?? ""),
  };
}

function productFromRow(row: Row, variants: ProductVariant[] = []): Product {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description ?? ""),
    kind: row.kind as ProductKind,
    categoryId: String(row.categoryId),
    categoryName: row.categoryName ? String(row.categoryName) : undefined,
    categorySlug: row.categorySlug ? String(row.categorySlug) : undefined,
    price: Number(row.price),
    compareAtPrice:
      row.compareAtPrice === null || row.compareAtPrice === undefined
        ? null
        : Number(row.compareAtPrice),
    costPrice: Number(row.costPrice ?? 0),
    unit: String(row.unit ?? "pcs"),
    imageUrl: (row.imageUrl as string | null) ?? null,
    stock: Number(row.stock ?? 0),
    sku: (row.sku as string | null) ?? null,
    minOrder: Number(row.minOrder ?? 1),
    isActive: Boolean(row.isActive),
    isFeatured: Boolean(row.isFeatured),
    metadata: parseJson<Record<string, unknown>>(row.metadata, {}),
    createdAt: String(row.createdAt ?? ""),
    updatedAt: String(row.updatedAt ?? ""),
    variants,
  };
}

export function totalStock(product: Product): number {
  if (product.kind === "digital_invitation") return 1;
  if (product.variants.length > 0) {
    return product.variants
      .filter((variant) => variant.isActive)
      .reduce((sum, variant) => sum + variant.stock, 0);
  }
  return product.stock;
}

export function displayPrice(product: Product): number {
  if (product.variants.length === 0) return product.price;
  const deltas = product.variants
    .filter((variant) => variant.isActive)
    .map((variant) => variant.priceDelta);
  return product.price + Math.min(0, ...deltas);
}

export interface ProductFilters {
  kind?: ProductKind;
  categorySlug?: string;
  search?: string;
  featured?: boolean;
  includeInactive?: boolean;
  sort?: "newest" | "price-asc" | "price-desc" | "name";
  limit?: number;
}

export async function getCategories(options?: {
  kind?: ProductKind;
  includeInactive?: boolean;
}): Promise<Category[]> {
  const sql = await getSql();
  const where: string[] = [];
  const params: unknown[] = [];
  if (!options?.includeInactive) where.push("is_active = true");
  if (options?.kind) {
    params.push(options.kind);
    where.push(`kind = $${params.length}`);
  }
  const rows = await sql.query<Row>(
    `select * from categories ${where.length ? `where ${where.join(" and ")}` : ""}
     order by sort_order asc, name asc`,
    params
  );
  return rows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: (row.description as string | null) ?? null,
    kind: row.kind as ProductKind,
    icon: String(row.icon ?? "Package"),
    imageUrl: (row.imageUrl as string | null) ?? null,
    sortOrder: Number(row.sortOrder ?? 0),
    isActive: Boolean(row.isActive),
    createdAt: String(row.createdAt ?? ""),
    updatedAt: String(row.updatedAt ?? ""),
  }));
}

async function variantsForProducts(
  productIds: string[],
  includeInactive: boolean
): Promise<Map<string, ProductVariant[]>> {
  const result = new Map<string, ProductVariant[]>();
  if (productIds.length === 0) return result;
  const sql = await getSql();
  const placeholders = productIds.map((_, index) => `$${index + 1}`).join(",");
  const rows = await sql.query<Row>(
    `select * from product_variants
     where product_id in (${placeholders}) ${includeInactive ? "" : "and is_active = true"}
     order by sort_order asc, name asc`,
    productIds
  );
  for (const row of rows) {
    const variant = variantFromRow(row);
    const list = result.get(variant.productId) ?? [];
    list.push(variant);
    result.set(variant.productId, list);
  }
  return result;
}

export async function getProducts(
  filters: ProductFilters = {}
): Promise<Product[]> {
  const sql = await getSql();
  const where: string[] = [];
  const params: unknown[] = [];

  if (!filters.includeInactive) where.push("p.is_active = true");
  if (filters.kind) {
    params.push(filters.kind);
    where.push(`p.kind = $${params.length}`);
  }
  if (filters.categorySlug) {
    params.push(filters.categorySlug);
    where.push(`c.slug = $${params.length}`);
  }
  if (filters.featured) where.push("p.is_featured = true");
  if (filters.search?.trim()) {
    params.push(`%${filters.search.trim()}%`);
    where.push(
      `(p.name ilike $${params.length} or p.description ilike $${params.length} or c.name ilike $${params.length})`
    );
  }

  const order =
    filters.sort === "price-asc"
      ? "p.price asc, p.name asc"
      : filters.sort === "price-desc"
        ? "p.price desc, p.name asc"
        : filters.sort === "name"
          ? "p.name asc"
          : "p.is_featured desc, p.created_at desc";

  params.push(Math.min(Math.max(filters.limit ?? 200, 1), 500));
  const rows = await sql.query<Row>(
    `select p.*, c.name as category_name, c.slug as category_slug
     from products p
     join categories c on c.id = p.category_id
     ${where.length ? `where ${where.join(" and ")}` : ""}
     order by ${order}
     limit $${params.length}`,
    params
  );

  const variants = await variantsForProducts(
    rows.map((row) => String(row.id)),
    Boolean(filters.includeInactive)
  );
  return rows.map((row) =>
    productFromRow(row, variants.get(String(row.id)) ?? [])
  );
}

export async function getHomeProducts(): Promise<{
  featured: Product[];
  printing: Product[];
  snacks: Product[];
  invitations: Product[];
}> {
  const sql = await getSql();
  const rows = await sql.query<Row & { section: string; position: number }>(
    `with selected as (
       (select p.id, 'featured'::text as section, row_number() over (order by p.created_at desc) as position
        from products p
        where p.is_active = true and p.is_featured = true
        order by p.created_at desc
        limit 8)
       union all
       (select p.id, 'printing'::text as section, row_number() over (order by p.is_featured desc, p.created_at desc) as position
        from products p
        where p.is_active = true and p.kind = 'printing'
        order by p.is_featured desc, p.created_at desc
        limit 4)
       union all
       (select p.id, 'snacks'::text as section, row_number() over (order by p.is_featured desc, p.created_at desc) as position
        from products p
        where p.is_active = true and p.kind = 'snack'
        order by p.is_featured desc, p.created_at desc
        limit 4)
       union all
       (select p.id, 'invitations'::text as section, row_number() over (order by p.is_featured desc, p.created_at desc) as position
        from products p
        where p.is_active = true and p.kind = 'digital_invitation'
        order by p.is_featured desc, p.created_at desc
        limit 4)
     )
     select selected.section, selected.position, p.*, c.name as category_name, c.slug as category_slug
     from selected
     join products p on p.id = selected.id
     join categories c on c.id = p.category_id
     order by selected.section, selected.position`
  );
  const variants = await variantsForProducts(
    [...new Set(rows.map((row) => String(row.id)))],
    false
  );
  const products = rows.map((row) =>
    productFromRow(row, variants.get(String(row.id)) ?? [])
  );
  const bySection = (section: string) =>
    products.filter((_, index) => rows[index].section === section);

  return {
    featured: bySection("featured"),
    printing: bySection("printing"),
    snacks: bySection("snacks"),
    invitations: bySection("invitations"),
  };
}

export const getProductBySlug = cache(async function getProductBySlug(
  slug: string,
  includeInactive = false
): Promise<Product | null> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    `select p.*, c.name as category_name, c.slug as category_slug
     from products p join categories c on c.id = p.category_id
     where p.slug = $1 ${includeInactive ? "" : "and p.is_active = true and c.is_active = true"}
     limit 1`,
    [slug]
  );
  if (!rows[0]) return null;
  const variants = await variantsForProducts(
    [String(rows[0].id)],
    includeInactive
  );
  return productFromRow(rows[0], variants.get(String(rows[0].id)) ?? []);
});

export async function getProductById(
  id: string,
  includeInactive = false
): Promise<Product | null> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    `select p.*, c.name as category_name, c.slug as category_slug
     from products p join categories c on c.id = p.category_id
     where p.id = $1 ${includeInactive ? "" : "and p.is_active = true"}
     limit 1`,
    [id]
  );
  if (!rows[0]) return null;
  const variants = await variantsForProducts([id], includeInactive);
  return productFromRow(rows[0], variants.get(id) ?? []);
}

export const getStoreSettings = cache(
  async function getStoreSettings(): Promise<StoreSettings> {
    const sql = await getSql();
    const rows = await sql.query<Row>(
      "select * from store_settings where id = 'default' limit 1"
    );
    const row = rows[0];
    if (!row) {
      return {
        id: "default",
        storeName: "WARUNG FAIZ",
        slogan: "Pesan Mudah, Belanja Praktis.",
        whatsapp: "6285139501904",
        address:
          "Jl. jacob ponto No.28, RT.20/RW.6, Sangkanhurip, Kec. Cigandamekar, Kabupaten Kuningan, Jawa Barat 45556",
        mapsUrl: null,
        operationalHours: "Senin - Minggu pukul 08.00 - 21.00 WIB",
        bankName: null,
        bankAccountNumber: null,
        bankAccountName: null,
        qrisImageUrl: null,
        deliveryFee: 0,
        minOrder: 0,
        announcement: null,
        promoBannerMessages: null,
        promoBannerLink: null,
        promoBannerActive: false,
        updatedAt: new Date().toISOString(),
      };
    }
    return {
      id: String(row.id),
      storeName: String(row.storeName ?? "WARUNG FAIZ"),
      slogan: String(row.slogan ?? "Pesan Mudah, Belanja Praktis."),
      whatsapp: String(row.whatsapp ?? "6285139501904"),
      address: (row.address as string | null) ?? null,
      mapsUrl: (row.mapsUrl as string | null) ?? null,
      operationalHours: (row.operationalHours as string | null) ?? null,
      bankName: (row.bankName as string | null) ?? null,
      bankAccountNumber: (row.bankAccountNumber as string | null) ?? null,
      bankAccountName: (row.bankAccountName as string | null) ?? null,
      qrisImageUrl: (row.qrisImageUrl as string | null) ?? null,
      deliveryFee: Number(row.deliveryFee ?? 0),
      minOrder: Number(row.minOrder ?? 0),
      announcement: (row.announcement as string | null) ?? null,
      promoBannerMessages:
        (row.promoBannerMessages as string | null) ?? null,
      promoBannerLink: (row.promoBannerLink as string | null) ?? null,
      promoBannerActive: Boolean(row.promoBannerActive),
      updatedAt: String(row.updatedAt ?? ""),
    };
  }
);

export async function countProducts(): Promise<number> {
  const sql = await getSql();
  const rows = await sql.query<{ count: number }>(
    "select count(*)::int as count from products"
  );
  return Number(rows[0]?.count ?? 0);
}
