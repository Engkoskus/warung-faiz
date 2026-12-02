import { NextResponse, type NextRequest } from "next/server";
import { trackOrder } from "@/lib/data/orders";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { trackOrderSchema } from "@/lib/validation";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`track:${clientIp(request)}`, 10, 60_000);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Tunggu sebentar." },
        { status: 429 }
      );
    }
    const body = await readJson(request);
    const parsed = trackOrderSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "Nomor pesanan dan WhatsApp wajib diisi dengan benar.",
        422
      );
    }
    const result = await trackOrder(
      parsed.data.orderNumber,
      parsed.data.whatsapp
    );
    if (!result) {
      throw new AppError(
        "Pesanan tidak ditemukan. Periksa nomor pesanan dan nomor WhatsApp.",
        404,
        "ORDER_NOT_FOUND"
      );
    }
    return NextResponse.json(
      {
        orderNumber: result.order.orderNumber,
        status: result.order.status,
        total: result.order.total,
        orderPath: `/pesanan/${encodeURIComponent(result.order.orderNumber)}?token=${result.token}`,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
