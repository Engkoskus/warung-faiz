import { NextResponse, type NextRequest } from "next/server";
import { getSql } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { loyaltyBalanceSchema } from "@/lib/validation";
import { normalizeWhatsapp } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(
      `loyalty-balance:${clientIp(request)}`,
      8,
      10 * 60 * 1000
    );
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba beberapa saat lagi." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
      );
    }

    const parsed = loyaltyBalanceSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      throw new AppError("Nomor WhatsApp dan nomor pesanan sebelumnya wajib diisi.", 422);
    }

    const sql = await getSql();
    const rows = await sql.query<{ loyaltyPoints: number }>(
      `select c.loyalty_points
       from customers c
       join orders o on o.customer_id = c.id
       where c.whatsapp = $1 and upper(o.order_number) = upper($2)
       limit 1`,
      [
        normalizeWhatsapp(parsed.data.whatsapp),
        parsed.data.previousOrderNumber,
      ]
    );
    if (!rows[0]) {
      throw new AppError(
        "Pelanggan tidak ditemukan. Pastikan nomor WhatsApp dan nomor pesanan sebelumnya cocok.",
        404,
        "LOYALTY_CUSTOMER_NOT_FOUND"
      );
    }

    return NextResponse.json(
      { points: Math.max(0, Number(rows[0].loyaltyPoints ?? 0)) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
