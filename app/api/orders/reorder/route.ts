import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getProductById } from "@/lib/data/catalog";
import { getOrderByNumberCustomer } from "@/lib/data/orders";
import { AppError } from "@/lib/errors";
import { resolveReorderLine } from "@/lib/orders/reorder";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reorderSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  token: z.string().trim().min(20).max(200),
});

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`reorder:${clientIp(request)}`, 10, 10 * 60 * 1000);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi beberapa saat." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
      );
    }

    const parsed = reorderSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      throw new AppError("Data pesanan untuk pemesanan ulang tidak valid.", 422);
    }

    const order = await getOrderByNumberCustomer(
      parsed.data.orderNumber,
      parsed.data.token
    );
    if (!order) {
      throw new AppError(
        "Pesanan tidak ditemukan atau tautannya tidak valid.",
        404,
        "ORDER_NOT_FOUND"
      );
    }

    const items = order.items ?? [];
    const resolutions = await Promise.all(
      items.map(async (item) => {
        const product = item.productId
          ? await getProductById(item.productId)
          : null;
        return resolveReorderLine(item, product);
      })
    );
    const lines = resolutions.flatMap((resolution) =>
      resolution.line ? [resolution.line] : []
    );

    return NextResponse.json(
      {
        items: lines,
        skipped: resolutions.flatMap((resolution) =>
          resolution.reason ? [resolution.reason] : []
        ),
        quantityAdjusted: resolutions.some(
          (resolution) => resolution.quantityAdjusted
        ),
        needsPrintUpload: lines.some((line) => line.kind === "printing"),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
