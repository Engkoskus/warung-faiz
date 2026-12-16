import { randomBytes, randomUUID } from "node:crypto";
import { allowedStatusesFor, ORDER_STATUS_LABEL } from "@/lib/constants";
import { getSql, withTransaction, type SqlClient } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { generateOrderNumber, orderTypeFromKinds } from "@/lib/orders/helpers";
import type {
  Delivery,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  Payment,
  PaymentMethod,
  PaymentStatus,
  ProductKind,
  PrintingSpec,
  StatusHistory,
} from "@/lib/types";
import {
  estimatePrintPrice,
  hasCompletePrintRates,
} from "@/lib/printing/pricing";
import { normalizeWhatsapp } from "@/lib/utils";
import { dpAmountFor, isDpRequired, type DpPolicy } from "@/lib/orders/dp";
import {
  discountForPoints,
  maxRedeemablePoints,
  pointsForSpend,
  LOYALTY_REDEEM_STEP,
} from "@/lib/loyalty/rules";
import type { CheckoutInput } from "@/lib/validation";
import {
  digitalInvitationConfigSchema,
  invitationResponsesSchema,
  type InvitationAnswer,
} from "@/lib/invitations/schema";

type Row = Record<string, unknown>;

function asNullableString(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function parseSpec(value: unknown): PrintingSpec {
  if (value && typeof value === "object") return value as PrintingSpec;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as PrintingSpec;
    } catch {
      return {};
    }
  }
  return {};
}

function parseJsonValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function mapOrder(row: Row, includeToken = false): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.orderNumber),
    ...(includeToken ? { publicToken: String(row.publicToken) } : {}),
    customerId: asNullableString(row.customerId),
    customerName: String(row.customerName),
    customerWhatsapp: String(row.customerWhatsapp ?? ""),
    orderType: row.orderType as OrderType,
    customerSegment: (row.customerSegment as Order["customerSegment"]) ?? "general",
    teacherPartnerId: asNullableString(row.teacherPartnerId),
    schoolName: asNullableString(row.schoolName),
    schoolLevel: asNullableString(row.schoolLevel),
    studentClass: asNullableString(row.studentClass),
    status: row.status as OrderStatus,
    paymentStatus: row.paymentStatus as PaymentStatus,
    paymentMethod: row.paymentMethod as PaymentMethod,
    shippingMethod: row.shippingMethod as "pickup" | "delivery",
    address: asNullableString(row.address),
    notes: asNullableString(row.notes),
    subtotal: Number(row.subtotal),
    discountTotal: Number(row.discountTotal ?? 0),
    pointsRedeemed: Number(row.pointsRedeemed ?? 0),
    pointsToEarn: Number(row.pointsToEarn ?? 0),
    pointsEarned: Number(row.pointsEarned ?? 0),
    shippingCost: Number(row.shippingCost ?? 0),
    total: Number(row.total),
    adminNote: asNullableString(row.adminNote),
    designStatus: row.designStatus as Order["designStatus"],
    priceStatus: row.priceStatus as Order["priceStatus"],
    stockRestored: Boolean(row.stockRestored),
    source: String(row.source ?? "web"),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
    paidAmount: Number(row.paidAmount ?? 0),
  };
}

export function mapOrderItem(row: Row): OrderItem {
  const rawCustomization = parseJsonValue(row.customization);
  const customization = Array.isArray(rawCustomization)
    ? rawCustomization.filter(
        (answer): answer is InvitationAnswer =>
          Boolean(
            answer &&
              typeof answer === "object" &&
              typeof (answer as InvitationAnswer).key === "string" &&
              typeof (answer as InvitationAnswer).label === "string" &&
              typeof (answer as InvitationAnswer).value === "string"
          )
      )
    : [];
  return {
    id: String(row.id),
    orderId: String(row.orderId),
    productId: asNullableString(row.productId),
    productName: String(row.productName),
    productSlug: String(row.productSlug),
    productKind: row.productKind as OrderItem["productKind"],
    variantId: asNullableString(row.variantId),
    variantName: asNullableString(row.variantName),
    quantity: Number(row.quantity),
    unitPrice: Number(row.unitPrice),
    costPrice: Number(row.costPrice ?? 0),
    lineTotal: Number(row.lineTotal),
    note: asNullableString(row.note),
    customization,
    printingSpec: parseSpec(row.printingSpec),
    uploadedFileId: asNullableString(row.uploadedFileId),
    createdAt: String(row.createdAt),
  };
}

export function mapPayment(row: Row): Payment {
  return {
    id: String(row.id),
    orderId: String(row.orderId),
    amount: Number(row.amount),
    method: row.method as PaymentMethod,
    status: row.status as Payment["status"],
    reference: asNullableString(row.reference),
    proofFileId: asNullableString(row.proofFileId),
    paidAt: asNullableString(row.paidAt),
    verifiedAt: asNullableString(row.verifiedAt),
    verifiedBy: asNullableString(row.verifiedBy),
    notes: asNullableString(row.notes),
    gatewayRedirectUrl: asNullableString(row.gatewayRedirectUrl),
    createdAt: String(row.createdAt),
  };
}

export function mapDelivery(row: Row): Delivery {
  return {
    id: String(row.id),
    orderId: String(row.orderId),
    method: row.method as Delivery["method"],
    courierName: asNullableString(row.courierName),
    trackingNumber: asNullableString(row.trackingNumber),
    shippedAt: asNullableString(row.shippedAt),
    deliveredAt: asNullableString(row.deliveredAt),
    notes: asNullableString(row.notes),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

export function mapHistory(row: Row): StatusHistory {
  return {
    id: String(row.id),
    orderId: String(row.orderId),
    fromStatus: asNullableString(row.fromStatus),
    toStatus: String(row.toStatus),
    note: asNullableString(row.note),
    changedBy: String(row.changedBy ?? "system"),
    createdAt: String(row.createdAt),
  };
}

async function fetchOrderDetail(
  sql: SqlClient,
  idOrNumber: { id?: string; number?: string },
  includeToken = false
): Promise<Order | null> {
  const filter = idOrNumber.id ? "o.id = $1" : "o.order_number = $1";
  const value = idOrNumber.id ?? idOrNumber.number;
  const rows = await sql.query<Row>(
    `select o.*,
       coalesce((select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verified'), 0)::int as paid_amount
     from orders o where ${filter} limit 1`,
    [value]
  );
  if (!rows[0]) return null;
  const order = mapOrder(rows[0], includeToken);

  const [items, payments, deliveries, history] = await Promise.all([
    sql.query<Row>(
      "select * from order_items where order_id = $1 order by created_at asc",
      [order.id]
    ),
    sql.query<Row>(
      "select * from payments where order_id = $1 order by created_at desc",
      [order.id]
    ),
    sql.query<Row>("select * from deliveries where order_id = $1 limit 1", [
      order.id,
    ]),
    sql.query<Row>(
      "select * from order_status_history where order_id = $1 order by created_at asc",
      [order.id]
    ),
  ]);

  order.items = items.map(mapOrderItem);
  order.payments = payments.map(mapPayment);
  order.delivery = deliveries[0] ? mapDelivery(deliveries[0]) : null;
  order.history = history.map(mapHistory);
  return order;
}

export async function getOrderByIdAdmin(id: string): Promise<Order | null> {
  const sql = await getSql();
  return fetchOrderDetail(sql, { id }, true);
}

export async function getOrderByNumberCustomer(
  orderNumber: string,
  token: string
): Promise<Order | null> {
  const sql = await getSql();
  const rows = await sql.query<{ id: string; token: string }>(
    "select id, public_token as token from orders where order_number = $1 limit 1",
    [orderNumber.trim().toUpperCase()]
  );
  if (!rows[0]) return null;
  if (!timingSafeStringEqual(rows[0].token, token)) return null;
  return fetchOrderDetail(sql, { id: rows[0].id }, false);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function trackOrder(
  orderNumber: string,
  whatsapp: string
): Promise<{ order: Order; token: string } | null> {
  const sql = await getSql();
  const normalized = normalizeWhatsapp(whatsapp);
  const rows = await sql.query<Row>(
    `select o.*, coalesce((select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verified'), 0)::int as paid_amount
     from orders o
     where upper(o.order_number) = upper($1) and o.customer_whatsapp = $2
     limit 1`,
    [orderNumber.trim(), normalized]
  );
  if (!rows[0]) return null;
  const order = mapOrder(rows[0]);
  return { order, token: String(rows[0].publicToken) };
}

export interface CreatedOrderResult {
  order: Order;
  orderNumber: string;
  token: string;
}

interface ResolvedLine {
  productId: string;
  productName: string;
  productSlug: string;
  productKind: ProductKind;
  variantId: string | null;
  variantName: string | null;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  lineTotal: number;
  note: string | null;
  customization: InvitationAnswer[];
  printingSpec: PrintingSpec;
  uploadId: string | null;
}

export async function createOrder(input: CheckoutInput): Promise<CreatedOrderResult> {
  const normalizedPhone = normalizeWhatsapp(input.whatsapp);

  const created = await withTransaction(async (tx) => {
    const settingsRows = await tx.query<Row>(
      "select * from store_settings where id = 'default' limit 1"
    );
    const settings = settingsRows[0];
    const deliveryFee = Number(settings?.deliveryFee ?? 0);
    const minOrder = Number(settings?.minOrder ?? 0);

    const lines: ResolvedLine[] = [];
    const seenUploads = new Set<string>();
    const reservedStock = new Map<string, number>();
    const dpLines: { kind: string; dpPolicy: DpPolicy }[] = [];

    for (const item of input.items) {
      const productRows = await tx.query<Row>(
        `select * from products where id = $1 and is_active = true for update`,
        [item.productId]
      );
      const product = productRows[0];
      if (!product) {
        throw new AppError(
          "Salah satu produk tidak tersedia. Muat ulang katalog.",
          409,
          "PRODUCT_UNAVAILABLE"
        );
      }
      if (product.kind === "snack" && item.printingSpec) {
        throw new AppError("Spesifikasi cetak tidak berlaku untuk camilan.");
      }
      if (
        product.kind === "digital_invitation" &&
        (item.printAnalysis || item.uploadId || item.printingSpec)
      ) {
        throw new AppError(
          "Data file cetak tidak berlaku untuk undangan digital.",
          422,
          "INVITATION_ITEM_INVALID"
        );
      }
      if (product.kind === "printing" && input.agreeEstimate !== true) {
        throw new AppError(
          "Konfirmasi bahwa harga cetak bersifat estimasi.",
          400,
          "PRINT_ESTIMATE_REQUIRED"
        );
      }

      let variant: Row | null = null;
      if (item.variantId) {
        const variantRows = await tx.query<Row>(
          `select * from product_variants
           where id = $1 and product_id = $2 and is_active = true for update`,
          [item.variantId, item.productId]
        );
        variant = variantRows[0] ?? null;
        if (!variant) {
          throw new AppError(
            "Varian produk tidak tersedia.",
            409,
            "VARIANT_UNAVAILABLE"
          );
        }
      }

      const activeVariantRows = await tx.query<Row>(
        `select id from product_variants where product_id = $1 and is_active = true`,
        [item.productId]
      );
      if (activeVariantRows.length > 0 && !variant) {
        throw new AppError(
          "Silakan pilih varian produk terlebih dahulu.",
          400,
          "VARIANT_REQUIRED"
        );
      }
      if (activeVariantRows.length === 0 && variant) {
        throw new AppError("Varian produk tidak valid.", 400);
      }

      const isDigitalInvitation = product.kind === "digital_invitation";
      if (isDigitalInvitation && item.quantity !== 1) {
        throw new AppError(
          "Setiap undangan digital harus dipesan satu per satu dengan biodata masing-masing.",
          422,
          "INVITATION_QUANTITY_INVALID"
        );
      }
      let customization: InvitationAnswer[] = [];
      if (isDigitalInvitation) {
        const metadata = parseJsonValue(product.metadata);
        const rawConfig =
          metadata && typeof metadata === "object"
            ? (metadata as Row).digitalInvitation
            : undefined;
        const config = digitalInvitationConfigSchema.safeParse(rawConfig);
        if (!config.success) {
          throw new AppError(
            "Konfigurasi undangan digital belum lengkap. Hubungi admin.",
            409,
            "INVITATION_CONFIG_INVALID"
          );
        }
        const parsedCustomization = invitationResponsesSchema(
          config.data.fields
        ).safeParse(item.customization ?? {});
        if (!parsedCustomization.success) {
          throw new AppError(
            parsedCustomization.error.issues[0]?.message ??
              "Periksa kembali data undangan.",
            422,
            "INVITATION_DATA_INVALID"
          );
        }
        customization = config.data.fields
          .map((field) => ({
            key: field.key,
            label: field.label,
            value: parsedCustomization.data[field.key] ?? "",
          }))
          .filter((answer) => answer.value.length > 0);
      } else if (item.customization && Object.keys(item.customization).length > 0) {
        throw new AppError(
          "Data personalisasi hanya berlaku untuk undangan digital.",
          422,
          "CUSTOMIZATION_NOT_ALLOWED"
        );
      }

      const available = variant
        ? Number(variant.stock)
        : Number(product.stock);
      const stockKey = variant
        ? `variant:${String(variant.id)}`
        : `product:${String(product.id)}`;
      const alreadyReserved = reservedStock.get(stockKey) ?? 0;
      if (!isDigitalInvitation && available - alreadyReserved < item.quantity) {
        throw new AppError(
          `Stok ${String(product.name)} tidak mencukupi. Tersedia ${Math.max(0, available - alreadyReserved)}.`,
          409,
          "INSUFFICIENT_STOCK"
        );
      }
      if (!isDigitalInvitation) {
        reservedStock.set(stockKey, alreadyReserved + item.quantity);
      }

      if (item.printAnalysis && product.kind !== "printing") {
        throw new AppError("Analisis file hanya berlaku untuk produk cetak.");
      }
      if (item.printAnalysis && !item.uploadId) {
        throw new AppError("Analisis cetak harus terhubung dengan file.");
      }

      if (item.uploadId) {
        if (product.kind !== "printing") {
          throw new AppError("File hanya dapat dilampirkan pada produk cetak.");
        }
        if (seenUploads.has(item.uploadId)) {
          throw new AppError("File yang sama tidak dapat dipakai dua kali.");
        }
        const fileRows = await tx.query<Row>(
          "select * from uploaded_files where id = $1 and order_id is null limit 1",
          [item.uploadId]
        );
        if (!fileRows[0]) {
          throw new AppError(
            "File tidak ditemukan atau sudah dipakai. Unggah ulang file Anda.",
            400,
            "FILE_INVALID"
          );
        }
        seenUploads.add(item.uploadId);
      }

      const configuredPrintRates = variant
        ? parseJsonValue(variant.printingPrices)
        : null;
      const hasConfiguredPrintRates =
        product.kind === "printing" &&
        hasCompletePrintRates(configuredPrintRates);
      if (
        item.uploadId &&
        hasConfiguredPrintRates &&
        !item.printAnalysis
      ) {
        throw new AppError(
          "File cetak belum dianalisis. Unggah ulang file sebelum checkout.",
          400,
          "PRINT_ANALYSIS_REQUIRED"
        );
      }

      const baseUnitPrice =
        Number(product.price) + (variant ? Number(variant.priceDelta) : 0);
      const unitPrice =
        hasConfiguredPrintRates && item.printAnalysis
          ? estimatePrintPrice(item.printAnalysis, configuredPrintRates)
          : baseUnitPrice;
      const lineTotal = unitPrice * item.quantity;
      const printingSpec: PrintingSpec =
        product.kind === "printing"
          ? {
              ...(item.printingSpec ?? {}),
              ...(item.printAnalysis
                ? {
                    analysis: item.printAnalysis,
                    ...(hasConfiguredPrintRates
                      ? { colorMode: "Analisis otomatis" }
                      : {}),
                  }
                : {}),
            }
          : {};

      {
        const meta = parseJsonValue(product.metadata);
        const policy =
          meta && typeof meta === "object" ? (meta as Row).dpPolicy : undefined;
        dpLines.push({
          kind: String(product.kind),
          dpPolicy: policy === "always" || policy === "none" ? policy : "default",
        });
      }
      lines.push({
        productId: String(product.id),
        productName: String(product.name),
        productSlug: String(product.slug),
        productKind: product.kind as ProductKind,
        variantId: variant ? String(variant.id) : null,
        variantName: variant ? String(variant.name) : null,
        quantity: item.quantity,
        unitPrice,
        costPrice: Number(product.costPrice ?? 0),
        lineTotal,
        note: item.note?.trim() || null,
        customization,
        printingSpec,
        uploadId: item.uploadId ?? null,
      });
    }

    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const hasPhysicalItems = lines.some(
      (line) => line.productKind !== "digital_invitation"
    );
    const shippingMethod = hasPhysicalItems ? input.shippingMethod : "pickup";
    if (minOrder > 0 && subtotal < minOrder) {
      throw new AppError(
        `Minimal belanja ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(minOrder)}.`,
        400,
        "MIN_ORDER"
      );
    }
    const customerRows = await tx.query<Row>(
      "select * from customers where whatsapp = $1 for update",
      [normalizedPhone]
    );
    let customerId: string;
    if (customerRows[0]) {
      customerId = String(customerRows[0].id);
      await tx.query(
        `update customers
         set name = $1, address = coalesce($2, address), updated_at = now()
         where id = $3`,
        [
          input.name.trim(),
          hasPhysicalItems ? input.address?.trim() || null : null,
          customerId,
        ]
      );
    } else {
      customerId = randomUUID();
      await tx.query(
        `insert into customers (id, name, whatsapp, address)
         values ($1,$2,$3,$4)`,
        [
          customerId,
          input.name.trim(),
          normalizedPhone,
          hasPhysicalItems ? input.address?.trim() || null : null,
        ]
      );
    }

    const customerBalanceRows = await tx.query<{ loyaltyPoints: number }>(
      "select loyalty_points from customers where id = $1 for update",
      [customerId]
    );
    const customerBalance = Math.max(
      0,
      Number(customerBalanceRows[0]?.loyaltyPoints ?? 0)
    );
    const pointsToRedeem = input.pointsToRedeem ?? 0;
    if (pointsToRedeem > 0) {
      const verifiedOrder = await tx.query<{ id: string }>(
        `select id from orders
         where customer_id = $1 and upper(order_number) = upper($2)
         limit 1`,
        [customerId, input.loyaltyOrderNumber]
      );
      if (!verifiedOrder[0]) {
        throw new AppError(
          "Verifikasi poin gagal. Nomor pesanan sebelumnya tidak cocok dengan WhatsApp.",
          403,
          "LOYALTY_VERIFICATION_FAILED"
        );
      }
    }
    if (pointsToRedeem % LOYALTY_REDEEM_STEP !== 0) {
      throw new AppError(
        `Penukaran poin harus kelipatan ${LOYALTY_REDEEM_STEP}.`,
        422,
        "LOYALTY_REDEMPTION_INVALID"
      );
    }
    if (pointsToRedeem > maxRedeemablePoints(customerBalance, subtotal)) {
      throw new AppError(
        "Saldo poin atau subtotal belanja tidak mencukupi untuk penukaran.",
        409,
        "LOYALTY_BALANCE_INSUFFICIENT"
      );
    }
    const discountTotal = discountForPoints(pointsToRedeem);
    const netSubtotal = subtotal - discountTotal;
    const pointsToEarn = pointsForSpend(netSubtotal);
    const shippingCost = shippingMethod === "delivery" ? deliveryFee : 0;
    const total = netSubtotal + shippingCost;

    const dpRequired = isDpRequired(dpLines, subtotal);
    if (dpRequired && input.paymentMethod === "cash") {
      throw new AppError(
        "Pesanan ini wajib DP. Pilih pembayaran QRIS atau Transfer Bank.",
        422,
        "DP_REQUIRES_ONLINE_PAYMENT"
      );
    }
    const amountDueNow =
      dpRequired && input.paymentPlan !== "full" ? dpAmountFor(total) : total;

    let orderNumber = generateOrderNumber();
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const exists = await tx.query<{ id: string }>(
        "select id from orders where order_number = $1 limit 1",
        [orderNumber]
      );
      if (exists.length === 0) break;
      if (attempt === 11) {
        throw new AppError("Gagal membuat nomor pesanan. Coba lagi.", 500);
      }
      orderNumber = generateOrderNumber();
    }

    const orderId = randomUUID();
    const token = randomBytes(24).toString("hex");
    const orderType = orderTypeFromKinds(lines.map((line) => line.productKind));
    const hasDesignWork = lines.some(
      (line) =>
        line.productKind === "printing" ||
        line.productKind === "digital_invitation"
    );
    const hasPrinting = lines.some((line) => line.productKind === "printing");
    const address = hasPhysicalItems ? input.address?.trim() || null : null;
    const notes = input.notes?.trim() || null;
    const now = new Date().toISOString();

    await tx.query(
      `insert into orders
        (id, order_number, public_token, customer_id, customer_name, customer_whatsapp,
         order_type, status, payment_status, payment_method, shipping_method, address, notes,
         subtotal, discount_total, points_redeemed, points_to_earn, points_earned,
         shipping_cost, total, design_status, price_status,
         source, created_at, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,'MENUNGGU_KONFIRMASI','unpaid',$8,$9,$10,$11,
               $12,$13,$14,$15,0,$16,$17,$18,$19,'web',$20,$20)`,
      [
        orderId,
        orderNumber,
        token,
        customerId,
        input.name.trim(),
        normalizedPhone,
        orderType,
        input.paymentMethod,
        shippingMethod,
        address,
        notes,
        subtotal,
        discountTotal,
        pointsToRedeem,
        pointsToEarn,
        shippingCost,
        total,
        hasDesignWork ? "pending" : "not_required",
        hasPrinting ? "pending" : "not_required",
        now,
      ]
    );

    if (
      (input.paymentMethod === "qris" || input.paymentMethod === "transfer") &&
      amountDueNow > 0
    ) {
      await tx.query(
        `insert into payments (id, order_id, amount, method, status, notes)
         values ($1,$2,$3,$4,'pending',$5)`,
        [
          randomUUID(),
          orderId,
          amountDueNow,
          input.paymentMethod,
          dpRequired && amountDueNow < total
            ? "DP 50% — menunggu bukti pembayaran"
            : "Pembayaran penuh — menunggu bukti pembayaran",
        ]
      );
    }

    if (pointsToRedeem > 0) {
      const updatedCustomer = await tx.query<{ id: string }>(
        `update customers set loyalty_points = loyalty_points - $1, updated_at = now()
         where id = $2 and loyalty_points >= $1 returning id`,
        [pointsToRedeem, customerId]
      );
      if (!updatedCustomer[0]) {
        throw new AppError(
          "Saldo poin berubah. Periksa kembali saldo lalu coba lagi.",
          409,
          "LOYALTY_BALANCE_INSUFFICIENT"
        );
      }
      await tx.query(
        `insert into loyalty_transactions
          (id, customer_id, order_id, transaction_type, points_delta, created_at)
         values ($1,$2,$3,'redeemed',$4,$5)`,
        [randomUUID(), customerId, orderId, -pointsToRedeem, now]
      );
    }

    for (const line of lines) {
      const itemId = randomUUID();
      await tx.query(
        `insert into order_items
          (id, order_id, product_id, product_name, product_slug, product_kind,
           variant_id, variant_name, quantity, unit_price, cost_price, line_total,
           production_cost_known, note, customization, printing_spec, uploaded_file_id, created_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
        [
          itemId,
          orderId,
          line.productId,
          line.productName,
          line.productSlug,
          line.productKind,
          line.variantId,
          line.variantName,
          line.quantity,
          line.unitPrice,
          line.costPrice,
          line.lineTotal,
          line.costPrice > 0,
          line.note,
          JSON.stringify(line.customization),
          JSON.stringify(line.printingSpec ?? {}),
          line.uploadId,
          now,
        ]
      );

      if (line.productKind === "printing") {
        await tx.query(
          `insert into printing_specifications
            (id, order_item_id, order_id, paper_size, material, color_mode, sides,
             finishing, quantity, design_notes, uploaded_file_id, created_at, updated_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12)`,
          [
            randomUUID(),
            itemId,
            orderId,
            line.printingSpec.paperSize ?? null,
            line.printingSpec.material ?? null,
            line.printingSpec.colorMode ?? null,
            line.printingSpec.sides ?? null,
            line.printingSpec.finishing ?? null,
            line.quantity,
            line.printingSpec.designNotes ?? null,
            line.uploadId,
            now,
          ]
        );
      }

      if (line.uploadId) {
        const attached = await tx.query<{ id: string }>(
          `update uploaded_files set order_id = $1
           where id = $2 and order_id is null returning id`,
          [orderId, line.uploadId]
        );
        if (!attached[0]) {
          throw new AppError(
            "File gagal dilampirkan ke pesanan. Unggah ulang file.",
            400,
            "FILE_ATTACH_FAILED"
          );
        }
      }

      if (line.productKind === "digital_invitation") {
        continue;
      }
      if (line.variantId) {
        const updated = await tx.query<{ id: string }>(
          `update product_variants set stock = stock - $1, updated_at = now()
           where id = $2 and stock >= $1 returning id`,
          [line.quantity, line.variantId]
        );
        if (!updated[0]) {
          throw new AppError(
            `Stok ${line.productName} baru saja habis. Perbarui keranjang.`,
            409,
            "INSUFFICIENT_STOCK"
          );
        }
      } else {
        const updated = await tx.query<{ id: string }>(
          `update products set stock = stock - $1, updated_at = now()
           where id = $2 and stock >= $1 returning id`,
          [line.quantity, line.productId]
        );
        if (!updated[0]) {
          throw new AppError(
            `Stok ${line.productName} baru saja habis. Perbarui keranjang.`,
            409,
            "INSUFFICIENT_STOCK"
          );
        }
      }
    }

    await tx.query(
      `insert into deliveries (id, order_id, method, created_at, updated_at)
       values ($1,$2,$3,$4,$4)`,
      [randomUUID(), orderId, shippingMethod, now]
    );

    await tx.query(
      `insert into order_status_history
        (id, order_id, from_status, to_status, note, changed_by, created_at)
       values ($1,$2,null,'MENUNGGU_KONFIRMASI',$3,'pelanggan',$4)`,
      [
        randomUUID(),
        orderId,
        "Pesanan dibuat dari website. Menunggu konfirmasi admin via WhatsApp.",
        now,
      ]
    );

    await tx.query(
      `update customers
       set total_orders = total_orders + 1,
           total_spent = total_spent + $1,
           updated_at = now()
       where id = $2`,
      [total, customerId]
    );

    const full = await fetchOrderDetail(tx, { id: orderId }, true);
    if (!full) throw new AppError("Pesanan gagal dibuat.", 500);
    return { order: full, orderNumber, token };
  });

  return created;
}

export interface OrderListFilters {
  search?: string;
  status?: string;
  type?: string;
  segment?: "general" | "teacher" | "student";
  school?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export async function listOrders(filters: OrderListFilters = {}): Promise<{
  orders: Order[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const sql = await getSql();
  const where: string[] = [];
  const params: unknown[] = [];
  if (filters.search?.trim()) {
    params.push(`%${filters.search.trim()}%`);
    where.push(
      `(order_number ilike $${params.length} or customer_name ilike $${params.length} or customer_whatsapp ilike $${params.length})`
    );
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`status = $${params.length}`);
  }
  if (filters.type) {
    params.push(filters.type);
    where.push(`order_type = $${params.length}`);
  }
  if (filters.segment) {
    params.push(filters.segment);
    where.push(`customer_segment = $${params.length}`);
  }
  if (filters.school?.trim()) {
    params.push(`%${filters.school.trim()}%`);
    where.push(`school_name ilike $${params.length}`);
  }
  if (filters.fromDate && /^\d{4}-\d{2}-\d{2}$/.test(filters.fromDate)) {
    params.push(filters.fromDate);
    where.push(`created_at >= $${params.length}::date`);
  }
  if (filters.toDate && /^\d{4}-\d{2}-\d{2}$/.test(filters.toDate)) {
    params.push(filters.toDate);
    where.push(`created_at < ($${params.length}::date + interval '1 day')`);
  }
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(Math.max(filters.limit ?? 20, 1), 100);
  const offset = (page - 1) * limit;

  const countRows = await sql.query<{ count: number }>(
    `select count(*)::int as count from orders ${where.length ? `where ${where.join(" and ")}` : ""}`,
    params
  );
  const total = Number(countRows[0]?.count ?? 0);

  const orderParams = [...params, limit, offset];
  const rows = await sql.query<Row>(
    `select o.*,
       coalesce((select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verified'), 0)::int as paid_amount
     from orders o
     ${where.length ? `where ${where.map((clause) => clause.replace(/\b(order_number|customer_name|customer_whatsapp|status|order_type|customer_segment|school_name|created_at)\b/g, "o.$1")).join(" and ")}` : ""}
     order by o.created_at desc
     limit $${orderParams.length - 1} offset $${orderParams.length}`,
    orderParams
  );

  return {
    orders: rows.map((row) => mapOrder(row)),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getOrdersForExport(): Promise<Order[]> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    `select o.*,
      coalesce((select sum(p.amount) from payments p where p.order_id = o.id and p.status = 'verified'), 0)::int as paid_amount
     from orders o order by o.created_at desc limit 5000`
  );
  return rows.map((row) => mapOrder(row));
}

export async function updateOrderStatus(
  orderId: string,
  nextStatus: string,
  actor: string,
  note?: string
): Promise<Order> {
  return withTransaction(async (tx) => {
    const rows = await tx.query<Row>(
      "select * from orders where id = $1 for update",
      [orderId]
    );
    const row = rows[0];
    if (!row) throw new AppError("Pesanan tidak ditemukan.", 404);
    const order = mapOrder(row);
    const allowed = allowedStatusesFor(order.orderType);
    if (!allowed.includes(nextStatus as OrderStatus)) {
      throw new AppError(
        `Status "${nextStatus}" tidak valid untuk pesanan ${order.orderType}.`,
        400,
        "INVALID_STATUS"
      );
    }
    if (order.status === nextStatus) return fetchOrderDetail(tx, { id: orderId }, true) as Promise<Order>;
    if (order.status === "DIBATALKAN") {
      throw new AppError(
        "Pesanan yang dibatalkan tidak dapat diaktifkan kembali.",
        400,
        "CANCELED_ORDER"
      );
    }

    if (nextStatus === "DIBATALKAN" && !order.stockRestored) {
      const items = await tx.query<Row>(
        "select variant_id, product_id, product_kind, quantity from order_items where order_id = $1",
        [orderId]
      );
      for (const item of items) {
        if (item.productKind === "digital_invitation") continue;
        if (item.variantId) {
          await tx.query(
            "update product_variants set stock = stock + $1, updated_at = now() where id = $2",
            [Number(item.quantity), String(item.variantId)]
          );
        } else if (item.productId) {
          await tx.query(
            "update products set stock = stock + $1, updated_at = now() where id = $2",
            [Number(item.quantity), String(item.productId)]
          );
        }
      }
      if (order.customerId) {
        await tx.query(
          `update customers set
             total_orders = greatest(0, total_orders - 1),
             total_spent = greatest(0, total_spent - $1),
             updated_at = now()
           where id = $2`,
          [order.total, order.customerId]
        );
      }
      await tx.query(
        "update orders set stock_restored = true where id = $1",
        [orderId]
      );
    }

    if (nextStatus === "DIBATALKAN" && order.customerId) {
      const redemption = await tx.query<{ id: string }>(
        `select id from loyalty_transactions
         where order_id = $1 and transaction_type = 'redeemed' limit 1`,
        [orderId]
      );
      if (redemption[0] && order.pointsRedeemed > 0) {
        await tx.query(
          `update customers set loyalty_points = loyalty_points + $1, updated_at = now()
           where id = $2`,
          [order.pointsRedeemed, order.customerId]
        );
        await tx.query(
          `insert into loyalty_transactions
            (id, customer_id, order_id, transaction_type, points_delta)
           values ($1,$2,$3,'redemption_refund',$4)`,
          [randomUUID(), order.customerId, orderId, order.pointsRedeemed]
        );
      }

      const earned = await tx.query<{ id: string }>(
        `select id from loyalty_transactions
         where order_id = $1 and transaction_type = 'earned' limit 1`,
        [orderId]
      );
      if (earned[0] && order.pointsEarned > 0) {
        await tx.query(
          `update customers set loyalty_points = loyalty_points - $1, updated_at = now()
           where id = $2`,
          [order.pointsEarned, order.customerId]
        );
        await tx.query(
          `insert into loyalty_transactions
            (id, customer_id, order_id, transaction_type, points_delta)
           values ($1,$2,$3,'earned_reversal',$4)`,
          [randomUUID(), order.customerId, orderId, -order.pointsEarned]
        );
      }
    }

    if (nextStatus === "SELESAI" && order.customerId && order.pointsToEarn > 0) {
      const earned = await tx.query<{ id: string }>(
        `select id from loyalty_transactions
         where order_id = $1 and transaction_type = 'earned' limit 1`,
        [orderId]
      );
      if (!earned[0]) {
        await tx.query(
          `update customers set loyalty_points = loyalty_points + $1, updated_at = now()
           where id = $2`,
          [order.pointsToEarn, order.customerId]
        );
        await tx.query(
          `insert into loyalty_transactions
            (id, customer_id, order_id, transaction_type, points_delta)
           values ($1,$2,$3,'earned',$4)`,
          [randomUUID(), order.customerId, orderId, order.pointsToEarn]
        );
        await tx.query(
          "update orders set points_earned = $1 where id = $2",
          [order.pointsToEarn, orderId]
        );
      }
    }

    await tx.query(
      `update orders set status = $1, updated_at = now() where id = $2`,
      [nextStatus, orderId]
    );
    await tx.query(
      `insert into order_status_history
        (id, order_id, from_status, to_status, note, changed_by)
       values ($1,$2,$3,$4,$5,$6)`,
      [
        randomUUID(),
        orderId,
        order.status,
        nextStatus,
        note?.trim() ||
          `Status diubah menjadi ${ORDER_STATUS_LABEL[nextStatus as OrderStatus] ?? nextStatus}.`,
        actor,
      ]
    );
    const updated = await fetchOrderDetail(tx, { id: orderId }, true);
    if (!updated) throw new AppError("Pesanan tidak ditemukan.", 404);
    return updated;
  });
}

export async function updateOrderFlags(
  orderId: string,
  data: {
    adminNote?: string;
    designStatus?: string;
    priceStatus?: string;
  }
): Promise<Order> {
  const sql = await getSql();
  const existing = await sql.query<Row>(
    "select * from orders where id = $1 limit 1",
    [orderId]
  );
  if (!existing[0]) throw new AppError("Pesanan tidak ditemukan.", 404);
  const order = mapOrder(existing[0]);
  if (order.orderType === "snack" && (data.designStatus || data.priceStatus)) {
    throw new AppError("Status desain/harga hanya untuk pesanan percetakan.");
  }
  await sql.query(
    `update orders set
       admin_note = coalesce($1, admin_note),
       design_status = coalesce($2, design_status),
       price_status = coalesce($3, price_status),
       updated_at = now()
     where id = $4`,
    [
      data.adminNote?.trim() || null,
      data.designStatus ?? null,
      data.priceStatus ?? null,
      orderId,
    ]
  );
  const full = await getOrderByIdAdmin(orderId);
  if (!full) throw new AppError("Pesanan tidak ditemukan.", 404);
  return full;
}

async function recalculatePaymentStatus(
  tx: SqlClient,
  orderId: string
): Promise<PaymentStatus> {
  const orderRows = await tx.query<{ total: number }>(
    "select total from orders where id = $1",
    [orderId]
  );
  if (!orderRows[0]) throw new AppError("Pesanan tidak ditemukan.", 404);
  const total = Number(orderRows[0].total);
  const sums = await tx.query<Row>(
    `select
       coalesce(sum(case when status = 'verified' then amount else 0 end), 0)::int as paid,
       coalesce(sum(case when status = 'refunded' then amount else 0 end), 0)::int as refunded
     from payments where order_id = $1`,
    [orderId]
  );
  const paid = Number(sums[0]?.paid ?? 0);
  const refunded = Number(sums[0]?.refunded ?? 0);
  let status: PaymentStatus = "unpaid";
  if (paid > 0 && paid >= total) status = "paid";
  else if (paid > 0) status = "partial";
  else if (refunded > 0) status = "refunded";
  await tx.query(
    "update orders set payment_status = $1, updated_at = now() where id = $2",
    [status, orderId]
  );
  return status;
}

export async function addPayment(
  orderId: string,
  input: {
    amount: number;
    method: PaymentMethod;
    status: Payment["status"];
    reference?: string;
    notes?: string;
  },
  actor: string
): Promise<Order> {
  return withTransaction(async (tx) => {
    const rows = await tx.query<Row>(
      "select * from orders where id = $1 limit 1",
      [orderId]
    );
    if (!rows[0]) throw new AppError("Pesanan tidak ditemukan.", 404);
    const id = randomUUID();
    const paidAt =
      input.status === "verified" ? new Date().toISOString() : null;
    await tx.query(
      `insert into payments
        (id, order_id, amount, method, status, reference, paid_at, verified_at, verified_by, notes)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        id,
        orderId,
        input.amount,
        input.method,
        input.status,
        input.reference?.trim() || null,
        paidAt,
        paidAt,
        input.status === "verified" ? actor : null,
        input.notes?.trim() || null,
      ]
    );
    await recalculatePaymentStatus(tx, orderId);
    const updated = await fetchOrderDetail(tx, { id: orderId }, true);
    return updated as Order;
  });
}

export async function updatePaymentStatus(
  paymentId: string,
  status: Payment["status"],
  actor: string
): Promise<Order> {
  return withTransaction(async (tx) => {
    const rows = await tx.query<Row>(
      "select * from payments where id = $1 limit 1",
      [paymentId]
    );
    if (!rows[0]) throw new AppError("Pembayaran tidak ditemukan.", 404);
    const orderId = String(rows[0].orderId);
    const verified = status === "verified";
    await tx.query(
      `update payments set
         status = $1,
         verified_at = case when $1 = 'verified' then now() else verified_at end,
         paid_at = case when $1 = 'verified' then coalesce(paid_at, now()) else paid_at end,
         verified_by = case when $1 = 'verified' then $2 else verified_by end
       where id = $3`,
      [status, actor, paymentId]
    );
    await recalculatePaymentStatus(tx, orderId);
    const updated = await fetchOrderDetail(tx, { id: orderId }, true);
    return updated as Order;
  });
}

export async function updateDelivery(
  orderId: string,
  input: {
    courierName?: string;
    trackingNumber?: string;
    notes?: string;
    markShipped?: boolean;
    markDelivered?: boolean;
  }
): Promise<Order> {
  const sql = await getSql();
  const existing = await sql.query<Row>(
    "select * from deliveries where order_id = $1 limit 1",
    [orderId]
  );
  if (!existing[0]) {
    const orders = await sql.query<Row>(
      "select shipping_method from orders where id = $1 limit 1",
      [orderId]
    );
    if (!orders[0]) throw new AppError("Pesanan tidak ditemukan.", 404);
    await sql.query(
      `insert into deliveries (id, order_id, method, courier_name, tracking_number, notes)
       values ($1,$2,$3,$4,$5,$6)`,
      [
        randomUUID(),
        orderId,
        String(orders[0].shippingMethod),
        input.courierName?.trim() || null,
        input.trackingNumber?.trim() || null,
        input.notes?.trim() || null,
      ]
    );
  }
  await sql.query(
    `update deliveries set
       courier_name = coalesce($1, courier_name),
       tracking_number = coalesce($2, tracking_number),
       notes = coalesce($3, notes),
       shipped_at = case when $4 then coalesce(shipped_at, now()) else shipped_at end,
       delivered_at = case when $5 then coalesce(delivered_at, now()) else delivered_at end,
       updated_at = now()
     where order_id = $6`,
    [
      input.courierName?.trim() || null,
      input.trackingNumber?.trim() || null,
      input.notes?.trim() || null,
      Boolean(input.markShipped),
      Boolean(input.markDelivered),
      orderId,
    ]
  );
  const updated = await getOrderByIdAdmin(orderId);
  if (!updated) throw new AppError("Pesanan tidak ditemukan.", 404);
  return updated;
}

export async function listCustomerOrders(whatsapp: string): Promise<Order[]> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    `select * from orders where customer_whatsapp = $1 order by created_at desc limit 50`,
    [normalizeWhatsapp(whatsapp)]
  );
  return rows.map((row) => mapOrder(row));
}


export async function submitPaymentProof(
  orderNumber: string,
  token: string,
  fileId: string
): Promise<void> {
  await withTransaction(async (tx) => {
    const rows = await tx.query<Row>(
      `select id, total, payment_method, payment_status, status, public_token
       from orders where order_number = $1 limit 1`,
      [orderNumber.trim().toUpperCase()]
    );
    const order = rows[0];
    if (!order || !timingSafeStringEqual(String(order.publicToken), token)) {
      throw new AppError("Pesanan tidak ditemukan.", 404);
    }
    const method = String(order.paymentMethod);
    if (method !== "qris" && method !== "transfer") {
      throw new AppError("Pesanan ini tidak memerlukan bukti pembayaran.", 400);
    }
    if (String(order.paymentStatus) === "paid" || String(order.status) === "DIBATALKAN") {
      throw new AppError("Pesanan ini sudah tidak menunggu pembayaran.", 409);
    }
    const orderId = String(order.id);

    const file = await tx.query<Row>(
      "select id, order_id, mime_type from uploaded_files where id = $1 limit 1",
      [fileId]
    );
    if (!file[0]) throw new AppError("File bukti tidak ditemukan. Unggah ulang.", 404);
    if (file[0].orderId && String(file[0].orderId) !== orderId) {
      throw new AppError("File tidak valid untuk pesanan ini.", 403);
    }
    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(String(file[0].mimeType))) {
      throw new AppError("Bukti pembayaran harus berupa gambar atau PDF.", 400);
    }
    await tx.query("update uploaded_files set order_id = $1 where id = $2", [orderId, fileId]);

    const pending = await tx.query<Row>(
      `select id from payments
       where order_id = $1 and status = 'pending' and method = $2
       order by created_at desc limit 1`,
      [orderId, method]
    );
    if (pending[0]) {
      await tx.query(
        "update payments set proof_file_id = $1, paid_at = now() where id = $2",
        [fileId, String(pending[0].id)]
      );
    } else {
      await tx.query(
        `insert into payments
          (id, order_id, amount, method, status, reference, proof_file_id, paid_at, notes)
         values ($1,$2,$3,$4,'pending',null,$5,now(),'Bukti pembayaran dari pelanggan')`,
        [randomUUID(), orderId, Number(order.total), method, fileId]
      );
    }
  });
}

export const UNPAID_ORDER_TTL_HOURS = 24;

/**
 * Batalkan otomatis pesanan QRIS/Transfer yang belum dibayar dan belum
 * mengunggah bukti setelah batas waktu. Stok dikembalikan lewat
 * updateOrderStatus.
 */
export async function expireUnpaidOrders(): Promise<{
  cancelled: string[];
  failed: string[];
}> {
  const sql = await getSql();
  const rows = await sql.query<{ id: string; orderNumber: string }>(
    `select o.id, o.order_number
     from orders o
     where o.payment_method in ('qris', 'transfer')
       and o.payment_status = 'unpaid'
       and o.status <> 'DIBATALKAN'
       and o.created_at < now() - make_interval(hours => $1::int)
       and not exists (
         select 1 from payments p
         where p.order_id = o.id
           and (p.proof_file_id is not null or p.status = 'verified')
       )
     order by o.created_at asc
     limit 100`,
    [UNPAID_ORDER_TTL_HOURS]
  );
  const cancelled: string[] = [];
  const failed: string[] = [];
  for (const row of rows) {
    try {
      await updateOrderStatus(
        row.id,
        "DIBATALKAN",
        "sistem",
        `Dibatalkan otomatis: belum dibayar dalam ${UNPAID_ORDER_TTL_HOURS} jam.`
      );
      await sql.query(
        `update payments set status = 'rejected'
         where order_id = $1 and status = 'pending'`,
        [row.id]
      );
      cancelled.push(row.orderNumber);
    } catch (error) {
      console.error("[cron/expire] gagal membatalkan", row.orderNumber, error);
      failed.push(row.orderNumber);
    }
  }
  return { cancelled, failed };
}
