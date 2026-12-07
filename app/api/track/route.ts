import { NextResponse, type NextRequest } from "next/server";
import { getOrderByNumberCustomer, trackOrder } from "@/lib/data/orders";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { trackOrderSchema, trackOrderTokenSchema } from "@/lib/validation";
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
    const tokenParsed = trackOrderTokenSchema.safeParse(body);
    const phoneParsed = trackOrderSchema.safeParse(body);
    if (!tokenParsed.success && !phoneParsed.success) {
      throw new AppError(
        "Masukkan nomor pesanan beserta WhatsApp atau token akses pesanan.",
        422
      );
    }
    let order;
    let accessToken: string;
    if (tokenParsed.success) {
      order = await getOrderByNumberCustomer(
        tokenParsed.data.orderNumber,
        tokenParsed.data.token
      );
      accessToken = tokenParsed.data.token;
    } else {
      if (!phoneParsed.success) {
        throw new AppError(
          "Masukkan nomor pesanan beserta WhatsApp atau token akses pesanan.",
          422
        );
      }
      const result = await trackOrder(
        phoneParsed.data.orderNumber,
        phoneParsed.data.whatsapp
      );
      order = result?.order ?? null;
      accessToken = result?.token ?? "";
    }
    if (!order || !accessToken) {
      throw new AppError(
        "Pesanan tidak ditemukan atau data akses tidak cocok.",
        404,
        "ORDER_NOT_FOUND"
      );
    }
    return NextResponse.json(
      {
        orderNumber: order.orderNumber,
        status: order.status,
        total: order.total,
        orderPath: `/pesanan/${encodeURIComponent(order.orderNumber)}?token=${accessToken}`,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
