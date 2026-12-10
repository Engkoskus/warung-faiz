import { randomUUID } from "node:crypto";
import { getSql, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type {
  Category,
  Customer,
  Order,
  Product,
  ProductKind,
  StoreSettings,
} from "@/lib/types";
import { safeImageUrl, slugify } from "@/lib/utils";
import type { z } from "zod";
import type { categorySchema, productSchema, settingsSchema } from "@/lib/validation";
import { getCategories, getProducts, totalStock } from "./catalog";
import { getOrderByIdAdmin, listOrders } from "./orders";

type Row = Record<string, unknown>;

function toInt(value: unknown): number {
  return Number(value ?? 0);
}

export async function adminListProducts(): Promise<Product[]> {
  return getProducts({ includeInactive: true, limit: 500, sort: "newest" });
}

export async function createProduct(
  input: z.infer<typeof productSchema>
): Promise<Product> {
  const sql = await getSql();
  const categoryRows = await sql.query<Row>(
    "select * from categories where id = $1 limit 1",
    [input.categoryId]
  );
  if (!categoryRows[0]) throw new AppError("Kategori tidak ditemukan.");
  if (categoryRows[0].kind !== input.kind) {
    throw new AppError("Jenis produk harus sama dengan jenis kategori.");
  }
  const slug = slugify(input.slug || input.name);
  if (!slug) throw new AppError("Slug produk tidak valid.");
  const existing = await sql.query<Row>(
    "select id from products where slug = $1 limit 1",
    [slug]
  );
  if (existing.length) throw new AppError("Slug produk sudah digunakan.");

  const image = input.imageUrl ? safeImageUrl(input.imageUrl) : null;
  if (input.imageUrl && !image) {
    throw new AppError("URL gambar harus http(s) atau path lokal yang valid.");
  }
  const id = randomUUID();
  const compare =
    input.compareAtPrice && input.compareAtPrice > input.price
      ? input.compareAtPrice
      : null;

  await withTransaction(async (tx) => {
    await tx.query(
      `insert into products
        (id, slug, name, description, kind, category_id, price, compare_at_price,
         cost_price, unit, image_url, stock, sku, min_order, is_active, is_featured, metadata)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [
        id,
        slug,
        input.name,
        input.description,
        input.kind,
        input.categoryId,
        input.price,
        compare,
        input.costPrice,
        input.unit,
        image,
        input.variants.length > 0 ? 0 : input.stock,
        input.sku?.trim() || null,
        input.minOrder,
        input.isActive,
        input.isFeatured,
        JSON.stringify(input.metadata ?? { demo: false }),
      ]
    );
    for (const [index, variant] of input.variants.entries()) {
      await tx.query(
        `insert into product_variants
          (id, product_id, name, variant_type, price_delta, stock, sku, is_active,
           sort_order, printing_prices)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          randomUUID(),
          id,
          variant.name,
          variant.variantType,
          variant.priceDelta,
          variant.stock,
          variant.sku?.trim() || null,
          variant.isActive,
          index,
          JSON.stringify(variant.printingPrices ?? {}),
        ]
      );
    }
  });

  const { getProductById } = await import("./catalog");
  const product = await getProductById(id, true);
  if (!product) throw new AppError("Produk gagal dibuat.", 500);
  return product;
}

export async function updateProduct(
  id: string,
  input: z.infer<typeof productSchema>
): Promise<Product> {
  const sql = await getSql();
  const existing = await sql.query<Row>(
    "select * from products where id = $1 limit 1",
    [id]
  );
  if (!existing[0]) throw new AppError("Produk tidak ditemukan.", 404);
  const categoryRows = await sql.query<Row>(
    "select * from categories where id = $1 limit 1",
    [input.categoryId]
  );
  if (!categoryRows[0]) throw new AppError("Kategori tidak ditemukan.");
  if (categoryRows[0].kind !== input.kind) {
    throw new AppError("Jenis produk harus sama dengan jenis kategori.");
  }
  const slug = slugify(input.slug || input.name);
  const duplicate = await sql.query<Row>(
    "select id from products where slug = $1 and id <> $2 limit 1",
    [slug, id]
  );
  if (duplicate.length) throw new AppError("Slug produk sudah digunakan.");
  const image = input.imageUrl ? safeImageUrl(input.imageUrl) : null;
  if (input.imageUrl && !image) {
    throw new AppError("URL gambar tidak valid.");
  }
  const compare =
    input.compareAtPrice && input.compareAtPrice > input.price
      ? input.compareAtPrice
      : null;
  const currentMetadata = (() => {
    const raw = existing[0].metadata;
    if (raw && typeof raw === "object") return raw as Record<string, unknown>;
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
    return {};
  })();

  await withTransaction(async (tx) => {
    await tx.query(
      `update products set
         slug = $1, name = $2, description = $3, kind = $4, category_id = $5,
         price = $6, compare_at_price = $7, cost_price = $8, unit = $9, image_url = $10,
         stock = $11, sku = $12, min_order = $13, is_active = $14, is_featured = $15,
         metadata = $16, updated_at = now()
       where id = $17`,
      [
        slug,
        input.name,
        input.description,
        input.kind,
        input.categoryId,
        input.price,
        compare,
        input.costPrice,
        input.unit,
        image,
        input.variants.length > 0 ? 0 : input.stock,
        input.sku?.trim() || null,
        input.minOrder,
        input.isActive,
        input.isFeatured,
        JSON.stringify({ ...currentMetadata, ...(input.metadata ?? {}) }),
        id,
      ]
    );

    const existingVariants = await tx.query<Row>(
      "select id from product_variants where product_id = $1",
      [id]
    );
    const keepIds = new Set(
      input.variants.map((variant) => variant.id).filter(Boolean)
    );
    for (const variant of existingVariants) {
      if (!keepIds.has(String(variant.id))) {
        await tx.query("delete from product_variants where id = $1", [
          String(variant.id),
        ]);
      }
    }

    for (const [index, variant] of input.variants.entries()) {
      if (variant.id) {
        await tx.query(
          `update product_variants set
             name = $1, variant_type = $2, price_delta = $3, stock = $4,
               sku = $5, is_active = $6, sort_order = $7, printing_prices = $8,
               updated_at = now()
             where id = $9 and product_id = $10`,
          [
            variant.name,
            variant.variantType,
            variant.priceDelta,
            variant.stock,
            variant.sku?.trim() || null,
            variant.isActive,
            index,
            JSON.stringify(variant.printingPrices ?? {}),
            variant.id,
            id,
          ]
        );
      } else {
        await tx.query(
          `insert into product_variants
            (id, product_id, name, variant_type, price_delta, stock, sku, is_active,
             sort_order, printing_prices)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            randomUUID(),
            id,
            variant.name,
            variant.variantType,
            variant.priceDelta,
            variant.stock,
            variant.sku?.trim() || null,
            variant.isActive,
            index,
            JSON.stringify(variant.printingPrices ?? {}),
          ]
        );
      }
    }
  });

  const { getProductById } = await import("./catalog");
  const product = await getProductById(id, true);
  if (!product) throw new AppError("Produk tidak ditemukan.", 404);
  return product;
}

export async function toggleProductActive(id: string): Promise<void> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    "select is_active from products where id = $1 limit 1",
    [id]
  );
  if (!rows[0]) throw new AppError("Produk tidak ditemukan.", 404);
  await sql.query(
    "update products set is_active = $1, updated_at = now() where id = $2",
    [!Boolean(rows[0].isActive), id]
  );
}

export async function deleteInactiveProduct(id: string): Promise<void> {
  const sql = await getSql();
  const deleted = await sql.query<Row>(
    "delete from products where id = $1 and is_active = false returning id",
    [id]
  );
  if (deleted.length) return;

  const rows = await sql.query<Row>(
    "select is_active from products where id = $1 limit 1",
    [id]
  );
  if (!rows[0]) throw new AppError("Produk tidak ditemukan.", 404);
  throw new AppError("Nonaktifkan produk sebelum menghapusnya.");
}

export async function updateStock(input: {
  productId: string;
  variantId?: string | null;
  stock: number;
}): Promise<void> {
  const sql = await getSql();
  if (input.variantId) {
    const result = await sql.query<Row>(
      `update product_variants set stock = $1, updated_at = now()
       where id = $2 and product_id = $3 returning id`,
      [input.stock, input.variantId, input.productId]
    );
    if (!result[0]) throw new AppError("Varian tidak ditemukan.", 404);
  } else {
    const variants = await sql.query<Row>(
      "select id from product_variants where product_id = $1 limit 1",
      [input.productId]
    );
    if (variants.length) {
      throw new AppError(
        "Produk memiliki varian. Perbarui stok per varian agar akurat."
      );
    }
    const result = await sql.query<Row>(
      `update products set stock = $1, updated_at = now() where id = $2 returning id`,
      [input.stock, input.productId]
    );
    if (!result[0]) throw new AppError("Produk tidak ditemukan.", 404);
  }
}

export async function listCategoriesAdmin(): Promise<
  Array<Category & { productCount: number }>
> {
  const sql = await getSql();
  const categories = await getCategories({ includeInactive: true });
  const counts = await sql.query<Row>(
    "select category_id, count(*)::int as count from products group by category_id"
  );
  const map = new Map(
    counts.map((row) => [String(row.categoryId), Number(row.count ?? 0)])
  );
  return categories.map((category) => ({
    ...category,
    productCount: map.get(category.id) ?? 0,
  }));
}

export async function saveCategory(
  input: z.infer<typeof categorySchema>,
  id?: string
): Promise<Category> {
  const sql = await getSql();
  const slug = slugify(input.slug);
  const duplicate = await sql.query<Row>(
    "select id from categories where slug = $1 and id <> $2 limit 1",
    [slug, id ?? ""]
  );
  if (duplicate.length) throw new AppError("Slug kategori sudah digunakan.");
  if (id) {
    const result = await sql.query<Row>(
      `update categories set
         slug=$1, name=$2, description=$3, kind=$4, icon=$5, sort_order=$6,
         is_active=$7, updated_at=now()
       where id=$8 returning *`,
      [
        slug,
        input.name,
        input.description?.trim() || null,
        input.kind,
        input.icon?.trim() || "Package",
        input.sortOrder,
        input.isActive,
        id,
      ]
    );
    if (!result[0]) throw new AppError("Kategori tidak ditemukan.", 404);
    const categories = await getCategories({ includeInactive: true });
    return categories.find((category) => category.id === id) as Category;
  }
  const newId = randomUUID();
  await sql.query(
    `insert into categories (id, slug, name, description, kind, icon, sort_order, is_active)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      newId,
      slug,
      input.name,
      input.description?.trim() || null,
      input.kind,
      input.icon?.trim() || "Package",
      input.sortOrder,
      input.isActive,
    ]
  );
  const categories = await getCategories({ includeInactive: true });
  return categories.find((category) => category.id === newId) as Category;
}

export async function toggleCategoryActive(id: string): Promise<void> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    "select is_active from categories where id = $1 limit 1",
    [id]
  );
  if (!rows[0]) throw new AppError("Kategori tidak ditemukan.", 404);
  await sql.query(
    "update categories set is_active = $1, updated_at = now() where id = $2",
    [!Boolean(rows[0].isActive), id]
  );
}

export async function listCustomers(search?: string): Promise<Customer[]> {
  const sql = await getSql();
  const params: unknown[] = [];
  let where = "";
  if (search?.trim()) {
    params.push(`%${search.trim()}%`);
    where = `where c.name ilike $1 or c.whatsapp ilike $1`;
  }
  const rows = await sql.query<Row>(
    `select
       c.id, c.name, c.whatsapp, c.address, c.notes,
       c.total_orders, c.total_spent, c.loyalty_points,
       c.created_at, c.updated_at,
       (select max(o.created_at) from orders o where o.customer_id = c.id) as last_order_at
     from customers c ${where}
     order by c.created_at desc limit 300`,
    params
  );
  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    whatsapp: String(row.whatsapp),
    address: (row.address as string | null) ?? null,
    notes: (row.notes as string | null) ?? null,
    totalOrders: toInt(row.totalOrders),
    totalSpent: toInt(row.totalSpent),
    loyaltyPoints: toInt(row.loyaltyPoints),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
    lastOrderAt: (row.lastOrderAt as string | null) ?? null,
  }));
}

export async function getCustomerDetail(id: string): Promise<{
  customer: Customer;
  orders: Order[];
} | null> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    "select * from customers where id = $1 limit 1",
    [id]
  );
  if (!rows[0]) return null;
  const row = rows[0];
  const orderRows = await sql.query<Row>(
    "select * from orders where customer_id = $1 order by created_at desc limit 100",
    [id]
  );
  const { mapOrder } = await import("./orders");
  return {
    customer: {
      id: String(row.id),
      name: String(row.name),
      whatsapp: String(row.whatsapp),
      address: (row.address as string | null) ?? null,
      notes: (row.notes as string | null) ?? null,
      totalOrders: toInt(row.totalOrders),
      totalSpent: toInt(row.totalSpent),
      loyaltyPoints: toInt(row.loyaltyPoints),
      createdAt: String(row.createdAt),
      updatedAt: String(row.updatedAt),
      lastOrderAt: null,
    },
    orders: orderRows.map((order) => mapOrder(order)),
  };
}

export async function updateStoreSettings(
  input: z.infer<typeof settingsSchema>
): Promise<StoreSettings> {
  const sql = await getSql();
  const map = (value: string | undefined) => value?.trim() || null;
  await sql.query(
    `update store_settings set
       store_name = $1, slogan = $2, whatsapp = $3, address = $4, maps_url = $5,
       operational_hours = $6, bank_name = $7, bank_account_number = $8,
       bank_account_name = $9, qris_image_url = $10, delivery_fee = $11,
       min_order = $12, announcement = $13, promo_banner_messages = $14,
       promo_banner_link = $15, promo_banner_active = $16, updated_at = now()
     where id = 'default'`,
    [
      input.storeName,
      input.slogan,
      input.whatsapp.replace(/[^\d]/g, ""),
      map(input.address),
      map(input.mapsUrl),
      map(input.operationalHours),
      map(input.bankName),
      map(input.bankAccountNumber),
      map(input.bankAccountName),
      map(input.qrisImageUrl),
      input.deliveryFee,
      input.minOrder,
      map(input.announcement),
      map(input.promoBannerMessages),
      map(input.promoBannerLink),
      input.promoBannerActive,
    ]
  );
  const { getStoreSettings } = await import("./catalog");
  return getStoreSettings();
}

// ── Dashboard & laporan ─────────────────────────────────────────────────────

function startOfJakartaDay(date = new Date()): Date {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value])
  );
  return new Date(`${parts.year}-${parts.month}-${parts.day}T00:00:00+07:00`);
}

export interface DashboardData {
  monthRevenue: number;
  monthOrders: number;
  monthProfit: number | null;
  todayOrders: number;
  pendingOrders: number;
  awaitingPayment: number;
  totalCustomers: number;
  lowStock: Array<{
    productId: string;
    variantId: string | null;
    name: string;
    variantName: string | null;
    stock: number;
    unit: string;
  }>;
  recentOrders: Order[];
  statusCounts: Array<{ status: string; count: number }>;
  dailySales: Array<{ date: string; revenue: number; orders: number }>;
  totalProducts: number;
}

export async function getDashboardData(): Promise<DashboardData> {
  const sql = await getSql();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const startDay = startOfJakartaDay(now);

  const monthStats = await sql.query<Row>(
    `select
       coalesce(sum(total),0)::int as revenue,
       count(*)::int as orders
     from orders
     where created_at >= $1 and status <> 'DIBATALKAN'`,
    [monthStart.toISOString()]
  );
  const profit = await sql.query<Row>(
    `select coalesce(sum(oi.line_total - (oi.cost_price * oi.quantity)),0)::int as profit,
       count(*) filter (where oi.production_cost_known = false)::int as unknown_cost_items
     from order_items oi join orders o on o.id = oi.order_id
     where o.created_at >= $1 and o.status <> 'DIBATALKAN'`,
    [monthStart.toISOString()]
  );
  const today = await sql.query<Row>(
    `select count(*)::int as count from orders where created_at >= $1`,
    [startDay.toISOString()]
  );
  const pending = await sql.query<Row>(
    `select count(*)::int as count from orders
     where status not in ('SELESAI','SELESAI_DITERIMA','DIBATALKAN')`
  );
  const waitingPay = await sql.query<Row>(
    `select count(*)::int as count from orders
     where payment_status in ('unpaid','partial')
       and status not in ('DIBATALKAN','SELESAI','SELESAI_DITERIMA')`
  );
  const customers = await sql.query<Row>(
    "select count(*)::int as count from customers"
  );
  const products = await sql.query<Row>(
    "select count(*)::int as count from products"
  );
  const statusRows = await sql.query<Row>(
    `select status, count(*)::int as count from orders
     where status not in ('SELESAI','SELESAI_DITERIMA','DIBATALKAN')
     group by status order by count desc`
  );

  const allProducts = await getProducts({
    includeInactive: true,
    limit: 500,
  });
  const lowStock: DashboardData["lowStock"] = [];
  for (const product of allProducts) {
    if (product.kind === "digital_invitation") continue;
    if (product.variants.length > 0) {
      for (const variant of product.variants) {
        if (variant.isActive && variant.stock <= 5) {
          lowStock.push({
            productId: product.id,
            variantId: variant.id,
            name: product.name,
            variantName: variant.name,
            stock: variant.stock,
            unit: product.unit,
          });
        }
      }
    } else if (product.stock <= 5) {
      lowStock.push({
        productId: product.id,
        variantId: null,
        name: product.name,
        variantName: null,
        stock: product.stock,
        unit: product.unit,
      });
    }
  }
  lowStock.sort((a, b) => a.stock - b.stock);

  const recent = await listOrders({ limit: 8 });
  const sevenDaysAgo = new Date(startDay.getTime() - 6 * 86_400_000);
  const salesRows = await sql.query<Row>(
    `select
       to_char(created_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD') as day,
       coalesce(sum(total),0)::int as revenue,
       count(*)::int as orders
     from orders
     where created_at >= $1 and status <> 'DIBATALKAN'
     group by day order by day asc`,
    [sevenDaysAgo.toISOString()]
  );
  const salesMap = new Map(
    salesRows.map((row) => [
      String(row.day),
      { revenue: toInt(row.revenue), orders: toInt(row.orders) },
    ])
  );
  const dailySales: DashboardData["dailySales"] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(startDay.getTime() - i * 86_400_000);
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
    dailySales.push({
      date: key,
      revenue: salesMap.get(key)?.revenue ?? 0,
      orders: salesMap.get(key)?.orders ?? 0,
    });
  }

  return {
    monthRevenue: toInt(monthStats[0]?.revenue),
    monthOrders: toInt(monthStats[0]?.orders),
    monthProfit: toInt(profit[0]?.unknownCostItems) > 0
      ? null
      : toInt(profit[0]?.profit),
    todayOrders: toInt(today[0]?.count),
    pendingOrders: toInt(pending[0]?.count),
    awaitingPayment: toInt(waitingPay[0]?.count),
    totalCustomers: toInt(customers[0]?.count),
    totalProducts: toInt(products[0]?.count),
    lowStock: lowStock.slice(0, 10),
    recentOrders: recent.orders,
    statusCounts: statusRows.map((row) => ({
      status: String(row.status),
      count: toInt(row.count),
    })),
    dailySales,
  };
}

export interface ReportData {
  from: string;
  to: string;
  orderCount: number;
  canceledCount: number;
  orderValue: number;
  productRevenue: number;
  cogs: number;
  grossProfit: number | null;
  profitAvailable: boolean;
  verifiedPayments: number;
  outstanding: number;
  byKind: Array<{
    kind: ProductKind;
    revenue: number;
    cogs: number;
    unknownCostItems: number;
    orders: number;
    items: number;
  }>;
  topProducts: Array<{
    name: string;
    kind: string;
    quantity: number;
    revenue: number;
  }>;
  paymentRecap: Array<{
    method: string;
    status: string;
    count: number;
    amount: number;
  }>;
  daily: Array<{ date: string; revenue: number; orders: number }>;
  unfinished: Order[];
  stockRecap: Array<{
    name: string;
    variant: string | null;
    stock: number;
    unit: string;
    costValue: number;
  }>;
}

export interface CustomerChannelReport {
  segment: "teacher" | "student";
  orderCount: number;
  revenue: number;
  pagesPrinted: number;
  repeatCustomers: number;
  topService: { name: string; quantity: number } | null;
  topSchool: { name: string; orders: number } | null;
}

export async function getCustomerChannelReports(
  fromIso: string,
  toIso: string
): Promise<CustomerChannelReport[]> {
  const sql = await getSql();
  const segments: CustomerChannelReport["segment"][] = ["teacher", "student"];
  return Promise.all(segments.map(async (segment) => {
    const params = [segment, fromIso, toIso];
    const [summary, repeats, service, school] = await Promise.all([
      sql.query<Row>(
        `select count(*) filter (where status <> 'DIBATALKAN')::int as order_count,
           coalesce(sum(total) filter (where status <> 'DIBATALKAN'),0)::int as revenue
         from orders where customer_segment = $1 and created_at between $2 and $3`,
        params
      ),
      sql.query<Row>(
        `select count(*)::int as count from (
           select customer_id from orders
           where customer_segment = $1 and created_at between $2 and $3
             and customer_id is not null and status <> 'DIBATALKAN'
           group by customer_id having count(*) > 1
         ) repeat_customers`,
        params
      ),
      sql.query<Row>(
        `select oi.product_name as name, sum(oi.quantity)::int as quantity
         from order_items oi join orders o on o.id = oi.order_id
         where o.customer_segment = $1 and o.created_at between $2 and $3
           and o.status <> 'DIBATALKAN'
         group by oi.product_name order by sum(oi.quantity) desc limit 1`,
        params
      ),
      sql.query<Row>(
        `select school_name as name, count(*)::int as orders from orders
         where customer_segment = $1 and created_at between $2 and $3
           and status <> 'DIBATALKAN' and school_name is not null
         group by school_name order by count(*) desc limit 1`,
        params
      ),
    ]);
    const pages = await sql.query<Row>(
      `select coalesce(sum(
         coalesce(nullif(oi.printing_spec->>'pageCount','')::int,
                  nullif(oi.printing_spec->'analysis'->>'pageCount','')::int, 0)
         * oi.quantity
       ),0)::int as pages
       from order_items oi join orders o on o.id = oi.order_id
       where o.customer_segment = $1 and o.created_at between $2 and $3
         and o.status <> 'DIBATALKAN'`,
      params
    );
    return {
      segment,
      orderCount: toInt(summary[0]?.orderCount),
      revenue: toInt(summary[0]?.revenue),
      pagesPrinted: toInt(pages[0]?.pages),
      repeatCustomers: toInt(repeats[0]?.count),
      topService: service[0]
        ? { name: String(service[0].name), quantity: toInt(service[0].quantity) }
        : null,
      topSchool: school[0]
        ? { name: String(school[0].name), orders: toInt(school[0].orders) }
        : null,
    };
  }));
}

export async function getReportData(
  fromInput?: string,
  toInput?: string
): Promise<ReportData> {
  const sql = await getSql();
  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const defaultTo = now;
  const from = fromInput
    ? new Date(`${fromInput}T00:00:00+07:00`)
    : defaultFrom;
  const to = toInput ? new Date(`${toInput}T23:59:59.999+07:00`) : defaultTo;
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    throw new AppError("Rentang tanggal tidak valid.");
  }
  if (from > to) throw new AppError("Tanggal awal harus sebelum tanggal akhir.");
  const params = [from.toISOString(), to.toISOString()];

  const summary = await sql.query<Row>(
    `select
       count(*)::int as order_count,
       coalesce(sum(case when status <> 'DIBATALKAN' then total else 0 end),0)::int as order_value,
       coalesce(sum(case when status = 'DIBATALKAN' then 1 else 0 end),0)::int as canceled_count
     from orders where created_at between $1 and $2`,
    params
  );
  const itemSummary = await sql.query<Row>(
    `select
       coalesce(sum(oi.line_total),0)::int as revenue,
       coalesce(sum(oi.cost_price * oi.quantity) filter (where oi.production_cost_known),0)::int as cogs,
       count(*) filter (where not oi.production_cost_known)::int as unknown_cost_items
     from order_items oi join orders o on o.id = oi.order_id
     where o.created_at between $1 and $2 and o.status <> 'DIBATALKAN'`,
    params
  );
  const payments = await sql.query<Row>(
    `select coalesce(sum(p.amount),0)::int as verified
     from payments p join orders o on o.id = p.order_id
     where o.created_at between $1 and $2 and p.status = 'verified'`,
    params
  );
  const byKindRows = await sql.query<Row>(
    `select
       oi.product_kind as kind,
       coalesce(sum(oi.line_total),0)::int as revenue,
       coalesce(sum(oi.cost_price * oi.quantity) filter (where oi.production_cost_known),0)::int as cogs,
       count(*) filter (where not oi.production_cost_known)::int as unknown_cost_items,
       count(distinct oi.order_id)::int as orders,
       coalesce(sum(oi.quantity),0)::int as items
     from order_items oi join orders o on o.id = oi.order_id
     where o.created_at between $1 and $2 and o.status <> 'DIBATALKAN'
     group by oi.product_kind`,
    params
  );
  const topRows = await sql.query<Row>(
    `select oi.product_name as name, oi.product_kind as kind,
       coalesce(sum(oi.quantity),0)::int as quantity,
       coalesce(sum(oi.line_total),0)::int as revenue
     from order_items oi join orders o on o.id = oi.order_id
     where o.created_at between $1 and $2 and o.status <> 'DIBATALKAN'
     group by oi.product_name, oi.product_kind
     order by quantity desc limit 10`,
    params
  );
  const paymentRecapRows = await sql.query<Row>(
    `select p.method, p.status, count(*)::int as count, coalesce(sum(p.amount),0)::int as amount
     from payments p join orders o on o.id = p.order_id
     where o.created_at between $1 and $2
     group by p.method, p.status order by p.method asc`,
    params
  );
  const dailyRows = await sql.query<Row>(
    `select to_char(created_at at time zone 'Asia/Jakarta','YYYY-MM-DD') as day,
       coalesce(sum(case when status <> 'DIBATALKAN' then total else 0 end),0)::int as revenue,
       count(*)::int as orders
     from orders where created_at between $1 and $2
     group by day order by day asc`,
    params
  );
  const unfinishedRes = await listOrders({ limit: 50 });
  const unfinished = unfinishedRes.orders.filter(
    (order) =>
      !["SELESAI", "SELESAI_DITERIMA", "DIBATALKAN"].includes(order.status)
  );
  const products = await getProducts({ includeInactive: false, limit: 500 });
  type StockRecap = {
    name: string;
    variant: string | null;
    stock: number;
    unit: string;
    costValue: number;
  };
  const stockRecap: StockRecap[] = products.flatMap(
    (product): StockRecap[] => {
      if (product.kind === "digital_invitation") return [];
      if (product.variants.length > 0) {
        return product.variants.map((variant) => ({
          name: product.name,
          variant: variant.name,
          stock: variant.stock,
          unit: product.unit,
          costValue: variant.stock * product.costPrice,
        }));
      }
      return [
        {
          name: product.name,
          variant: null,
          stock: product.stock,
          unit: product.unit,
          costValue: product.stock * product.costPrice,
        },
      ];
    }
  );

  const byKindMap = new Map(byKindRows.map((row) => [String(row.kind), row]));
  const profitAvailable = toInt(itemSummary[0]?.unknownCostItems) === 0;
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    orderCount: toInt(summary[0]?.orderCount),
    canceledCount: toInt(summary[0]?.canceledCount),
    orderValue: toInt(summary[0]?.orderValue),
    productRevenue: toInt(itemSummary[0]?.revenue),
    cogs: toInt(itemSummary[0]?.cogs),
    grossProfit: profitAvailable
      ? toInt(itemSummary[0]?.revenue) - toInt(itemSummary[0]?.cogs)
      : null,
    profitAvailable,
    verifiedPayments: toInt(payments[0]?.verified),
    outstanding: Math.max(
      0,
      toInt(itemSummary[0]?.revenue) - toInt(payments[0]?.verified)
    ),
    byKind: (["printing", "snack", "digital_invitation"] as ProductKind[]).map((kind) => ({
      kind,
      revenue: toInt(byKindMap.get(kind)?.revenue),
      cogs: toInt(byKindMap.get(kind)?.cogs),
      unknownCostItems: toInt(byKindMap.get(kind)?.unknownCostItems),
      orders: toInt(byKindMap.get(kind)?.orders),
      items: toInt(byKindMap.get(kind)?.items),
    })),
    topProducts: topRows.map((row) => ({
      name: String(row.name),
      kind: String(row.kind),
      quantity: toInt(row.quantity),
      revenue: toInt(row.revenue),
    })),
    paymentRecap: paymentRecapRows.map((row) => ({
      method: String(row.method),
      status: String(row.status),
      count: toInt(row.count),
      amount: toInt(row.amount),
    })),
    daily: dailyRows.map((row) => ({
      date: String(row.day),
      revenue: toInt(row.revenue),
      orders: toInt(row.orders),
    })),
    unfinished,
    stockRecap,
  };
}

export async function getPaymentsOverview(): Promise<{
  pending: number;
  verified: number;
  ordersAwaiting: number;
}> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    `select
       coalesce(sum(case when status = 'pending' then amount else 0 end),0)::int as pending,
       coalesce(sum(case when status = 'verified' then amount else 0 end),0)::int as verified
     from payments`
  );
  const orders = await sql.query<Row>(
    `select count(*)::int as count from orders where payment_status in ('unpaid','partial') and status <> 'DIBATALKAN'`
  );
  return {
    pending: toInt(rows[0]?.pending),
    verified: toInt(rows[0]?.verified),
    ordersAwaiting: toInt(orders[0]?.count),
  };
}

export async function getShippingOverview(): Promise<{
  deliveryOrders: Order[];
  pickupOrders: Order[];
}> {
  const sql = await getSql();
  const delivery = await sql.query<Row>(
    `select o.*, coalesce((select sum(p.amount) from payments p where p.order_id=o.id and p.status='verified'),0)::int as paid_amount
     from orders o where o.shipping_method = 'delivery'
       and o.status not in ('SELESAI','SELESAI_DITERIMA','DIBATALKAN')
     order by o.created_at asc limit 100`
  );
  const pickup = await sql.query<Row>(
    `select o.*, coalesce((select sum(p.amount) from payments p where p.order_id=o.id and p.status='verified'),0)::int as paid_amount
     from orders o where o.shipping_method = 'pickup'
       and o.status not in ('SELESAI','SELESAI_DITERIMA','DIBATALKAN')
     order by o.created_at asc limit 100`
  );
  const { mapOrder } = await import("./orders");
  return {
    deliveryOrders: delivery.map((row) => mapOrder(row)),
    pickupOrders: pickup.map((row) => mapOrder(row)),
  };
}

export async function deleteProduct(id: string): Promise<void> {
  const sql = await getSql();
  const orderRefs = await sql.query<Row>(
    "select id from order_items where product_id = $1 limit 1",
    [id]
  );
  if (orderRefs.length) {
    await sql.query(
      "update products set is_active = false, updated_at = now() where id = $1",
      [id]
    );
    return;
  }
  await sql.query("delete from products where id = $1", [id]);
}

export { getOrderByIdAdmin, totalStock };
