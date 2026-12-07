import { randomBytes, randomUUID } from "node:crypto";
import { getSql, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { generateOrderNumber } from "@/lib/orders/helpers";
import { normalizeWhatsapp } from "@/lib/utils";
import { estimatePrintServicePrice } from "@/lib/printing/service-pricing";
import type { PrintServiceRate } from "@/lib/types";
import type { printServiceOrderSchema, printServiceRateSchema } from "@/lib/validation";
import type { printPromotionSchema } from "@/lib/validation";
import type { z } from "zod";

type Row = Record<string, unknown>;
type RateInput = z.infer<typeof printServiceRateSchema>;
type OrderInput = z.infer<typeof printServiceOrderSchema>;
type PromotionInput = z.infer<typeof printPromotionSchema>;

function mapRate(row: Row): PrintServiceRate {
  return {
    id: String(row.id),
    segment: row.segment as PrintServiceRate["segment"],
    serviceCode: String(row.serviceCode),
    serviceName: String(row.serviceName),
    paperType: String(row.paperType),
    blackWhiteSingle: Number(row.blackWhiteSingle),
    blackWhiteDuplex: Number(row.blackWhiteDuplex),
    lightColorSingle: Number(row.lightColorSingle),
    lightColorDuplex: Number(row.lightColorDuplex),
    mediumColorSingle: Number(row.mediumColorSingle),
    mediumColorDuplex: Number(row.mediumColorDuplex),
    fullColorSingle: Number(row.fullColorSingle),
    fullColorDuplex: Number(row.fullColorDuplex),
    finishingPrice: Number(row.finishingPrice),
    minimumCopies: Number(row.minimumCopies),
    validFrom: (row.validFrom as string | null) ?? null,
    validUntil: (row.validUntil as string | null) ?? null,
    isActive: Boolean(row.isActive),
  };
}

export async function listPrintServiceRates(
  segment: "teacher" | "student",
  includeInactive = false
): Promise<PrintServiceRate[]> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    `select * from print_service_rates
     where segment = $1
       ${includeInactive ? "" : "and is_active = true"}
       and (valid_from is null or valid_from <= now())
       and (valid_until is null or valid_until > now())
     order by service_name, paper_type`,
    [segment]
  );
  return rows.map(mapRate);
}

export async function savePrintServiceRate(input: RateInput): Promise<void> {
  const sql = await getSql();
  await sql.query(
    `insert into print_service_rates
      (id, segment, service_code, service_name, paper_type,
       black_white_single, black_white_duplex, color_single, color_duplex,
       light_color_single, light_color_duplex,
       medium_color_single, medium_color_duplex,
       full_color_single, full_color_duplex,
       finishing_price, minimum_copies, is_active, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,now())
     on conflict (segment, service_code, paper_type) do update set
       service_name = excluded.service_name,
       black_white_single = excluded.black_white_single,
       black_white_duplex = excluded.black_white_duplex,
       color_single = excluded.color_single,
       color_duplex = excluded.color_duplex,
       light_color_single = excluded.light_color_single,
       light_color_duplex = excluded.light_color_duplex,
       medium_color_single = excluded.medium_color_single,
       medium_color_duplex = excluded.medium_color_duplex,
       full_color_single = excluded.full_color_single,
       full_color_duplex = excluded.full_color_duplex,
       finishing_price = excluded.finishing_price,
       minimum_copies = excluded.minimum_copies,
       is_active = excluded.is_active,
       updated_at = now()`,
    [
      randomUUID(),
      input.segment,
      input.serviceCode,
      input.serviceName,
      input.paperType,
      input.blackWhiteSingle,
      input.blackWhiteDuplex,
      input.fullColorSingle,
      input.fullColorDuplex,
      input.lightColorSingle,
      input.lightColorDuplex,
      input.mediumColorSingle,
      input.mediumColorDuplex,
      input.fullColorSingle,
      input.fullColorDuplex,
      input.finishingPrice,
      input.minimumCopies,
      input.isActive,
    ]
  );
}

export async function listPrintPromotions() {
  const sql = await getSql();
  return sql.query<Row>(
    "select * from print_promotions order by created_at desc"
  );
}

export async function savePrintPromotion(input: PromotionInput): Promise<void> {
  const sql = await getSql();
  await sql.query(
    `insert into print_promotions
      (id, name, service_code, discount_type, discount_value, minimum_copies,
       valid_from, valid_until, is_active, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,now())`,
    [
      randomUUID(),
      input.name,
      input.serviceCode?.trim() || null,
      input.discountType,
      input.discountValue,
      input.minimumCopies,
      input.validFrom || null,
      input.validUntil || null,
      input.isActive,
    ]
  );
}

export async function setPrintPromotionActive(
  id: string,
  active: boolean
): Promise<void> {
  const sql = await getSql();
  const rows = await sql.query<{ id: string }>(
    "update print_promotions set is_active = $1, updated_at = now() where id = $2 returning id",
    [active, id]
  );
  if (!rows[0]) throw new AppError("Promo tidak ditemukan.", 404);
}

export async function createPrintServiceOrder(
  input: OrderInput,
  teacherPartnerId?: string
): Promise<{ orderId: string; orderNumber: string; token: string; total: number }> {
  if (input.segment === "teacher" && !teacherPartnerId) {
    throw new AppError("Masuk sebagai mitra yang disetujui untuk memesan.", 401);
  }
  const normalizedWhatsapp = input.whatsapp
    ? normalizeWhatsapp(input.whatsapp)
    : null;

  return withTransaction(async (tx) => {
    let teacher: Row | null = null;
    if (teacherPartnerId) {
      const partnerRows = await tx.query<Row>(
        `select * from teacher_partners
         where id = $1 and status = 'approved' for update`,
        [teacherPartnerId]
      );
      teacher = partnerRows[0] ?? null;
      if (!teacher) throw new AppError("Status mitra tidak lagi aktif.", 403);
    }

    const rateRows = await tx.query<Row>(
      `select * from print_service_rates
       where segment = $1 and service_code = $2 and paper_type = $3
         and is_active = true
         and (valid_from is null or valid_from <= now())
         and (valid_until is null or valid_until > now())
       limit 1 for update`,
      [input.segment, input.serviceCode, input.paperType]
    );
    const rate = rateRows[0];
    if (!rate) {
      throw new AppError("Tarif layanan ini belum tersedia.", 409, "RATE_UNAVAILABLE");
    }
    if (input.copies < Number(rate.minimumCopies)) {
      throw new AppError(
        `Minimal pemesanan ${Number(rate.minimumCopies)} rangkap.`,
        422,
        "MINIMUM_COPIES"
      );
    }

    const mappedRate = mapRate(rate);
    const finishing = input.finishing ? Number(rate.finishingPrice) : 0;
    const estimate = estimatePrintServicePrice({
      rate: mappedRate,
      analysis: input.analysis,
      copies: input.copies,
      sides: input.sides,
      finishing: input.finishing,
    });
    const subtotal = estimate.subtotal;
    let discount = 0;
    let promoId: string | null = null;
    if (input.segment === "teacher") {
      const promoRows = await tx.query<Row>(
        `select * from print_promotions
         where segment = 'teacher' and is_active = true
           and (service_code is null or service_code = $1)
           and minimum_copies <= $2
           and (valid_from is null or valid_from <= now())
           and (valid_until is null or valid_until > now())
         order by created_at desc`,
        [input.serviceCode, input.copies]
      );
      for (const promo of promoRows) {
        const candidate = promo.discountType === "percent"
          ? Math.floor(subtotal * Number(promo.discountValue) / 100)
          : Math.min(subtotal, Number(promo.discountValue));
        if (candidate > discount) {
          promoId = String(promo.id);
          discount = candidate;
        }
      }
    }
    const total = Math.max(0, subtotal - discount);
    if (!Number.isSafeInteger(total)) {
      throw new AppError("Total pesanan melebihi batas yang didukung.", 422);
    }

    let customerId: string | null = null;
    if (normalizedWhatsapp) {
      const customerRows = await tx.query<Row>(
        "select id from customers where whatsapp = $1 for update",
        [normalizedWhatsapp]
      );
      if (customerRows[0]) {
        customerId = String(customerRows[0].id);
      } else {
        customerId = randomUUID();
        await tx.query(
          "insert into customers (id, name, whatsapp) values ($1,$2,$3)",
          [
            customerId,
            teacher ? String(teacher.fullName) : input.studentName!.trim(),
            normalizedWhatsapp,
          ]
        );
      }
    }

    if (input.uploadId) {
      const files = await tx.query<{ id: string }>(
        `select id from uploaded_files where id = $1 and order_id is null`,
        [input.uploadId]
      );
      if (!files[0]) {
        throw new AppError("File tidak valid atau sudah dipakai. Unggah ulang.", 400);
      }
    }

    let orderNumber = generateOrderNumber();
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const exists = await tx.query<{ id: string }>(
        "select id from orders where order_number = $1 limit 1",
        [orderNumber]
      );
      if (exists.length === 0) break;
      if (attempt === 11) throw new AppError("Gagal membuat nomor pesanan.", 500);
      orderNumber = generateOrderNumber();
    }

    const orderId = randomUUID();
    const token = randomBytes(24).toString("hex");
    const customerName = teacher
      ? String(teacher.fullName)
      : input.studentName!.trim();
    const schoolName = teacher
      ? String(teacher.schoolName)
      : input.schoolName!.trim();
    const schoolLevel = teacher
      ? String(teacher.schoolLevel)
      : input.schoolLevel ?? null;
    const studentClass = teacher ? null : input.studentClass!.trim();
    const note = input.note?.trim() || null;

    await tx.query(
      `insert into orders
        (id, order_number, public_token, customer_id, customer_name,
         customer_whatsapp, order_type, customer_segment, teacher_partner_id,
         school_name, school_level, student_class, print_promotion_id, status, payment_status,
         payment_method, shipping_method, notes, subtotal, discount_total,
         total, design_status, price_status, source)
       values ($1,$2,$3,$4,$5,$6,'printing',$7,$8,$9,$10,$11,$12,
         'MENUNGGU_KONFIRMASI','unpaid','cash','pickup',$13,$14,$15,$16,
         'pending','pending',$17)`,
      [
        orderId,
        orderNumber,
        token,
        customerId,
        customerName,
        normalizedWhatsapp,
        input.segment,
        teacherPartnerId ?? null,
        schoolName,
        schoolLevel,
        studentClass,
        promoId,
        note,
        subtotal,
        discount,
        total,
        `${input.segment}-print`,
      ]
    );

    const itemId = randomUUID();
    const printingSpec = {
      serviceCode: input.serviceCode,
      paperType: input.paperType,
      pageCount: input.pageCount,
      copies: input.copies,
      colorMode:
        input.analysis.blackWhitePages === input.pageCount
          ? "black_white"
          : input.analysis.blackWhitePages === 0
            ? "color"
            : "mixed",
      analysis: input.analysis,
      sides: input.sides,
      finishing,
      ...(input.segment === "teacher" ? { subject: teacher?.subject ?? null } : {}),
    };
    await tx.query(
      `insert into order_items
        (id, order_id, product_name, product_slug, product_kind, quantity,
         unit_price, cost_price, line_total, production_cost_known, note,
         printing_spec, uploaded_file_id)
       values ($1,$2,$3,$4,'printing',$5,$6,0,$7,false,$8,$9,$10)`,
      [
        itemId,
        orderId,
        String(rate.serviceName),
        String(input.serviceCode),
        input.copies,
        estimate.unitPrice,
        subtotal,
        note,
        JSON.stringify(printingSpec),
        input.uploadId ?? null,
      ]
    );
    await tx.query(
      `insert into printing_specifications
        (id, order_item_id, order_id, paper_size, color_mode, sides,
         finishing, quantity, design_notes, uploaded_file_id, price_status)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending')`,
      [
        randomUUID(),
        itemId,
        orderId,
        input.paperType,
        printingSpec.colorMode,
        input.sides,
        input.finishing ? "Finishing" : null,
        input.copies,
        note,
        input.uploadId ?? null,
      ]
    );
    await tx.query(
      `insert into order_status_history
        (id, order_id, to_status, changed_by, note)
       values ($1,$2,'MENUNGGU_KONFIRMASI','system','Pesanan cetak baru')`,
      [randomUUID(), orderId]
    );
    if (input.uploadId) {
      await tx.query(
        "update uploaded_files set order_id = $1 where id = $2 and order_id is null",
        [orderId, input.uploadId]
      );
    }
    if (customerId) {
      await tx.query(
        `update customers set total_orders = total_orders + 1,
         total_spent = total_spent + $1, updated_at = now() where id = $2`,
        [total, customerId]
      );
    }
    return { orderId, orderNumber, token, total };
  });
}
