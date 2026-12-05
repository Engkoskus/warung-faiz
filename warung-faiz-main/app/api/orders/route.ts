import { NextResponse, type NextRequest } from "next/server";
import { createOrder } from "@/lib/data/orders";
import { getStoreSettings } from "@/lib/data/catalog";
import { buildOrderWhatsAppMessage, buildWhatsAppLink } from "@/lib/orders/helpers";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { checkoutSchema } from "@/lib/validation";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(
      `checkout:${clientIp(request)}`,
      12,
      10 * 60 * 1000
    );
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi beberapa saat." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
      );
    }

    const raw = await readJson(request);
    const parsed = checkoutSchema.safeParse(raw);
    if (!parsed.success) {
      const details: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        details[key] = [...(details[key] ?? []), issue.message];
      }
      throw new AppError(
        "Periksa kembali data pesanan Anda.",
        422,
        "VALIDATION_ERROR",
        details
      );
    }

    const created = await createOrder(parsed.data);
    const store = await getStoreSettings();
    const origin = new URL(request.url).origin;
    const orderPath = `/pesanan/${encodeURIComponent(created.orderNumber)}?token=${created.token}`;
    const orderPageUrl = `${origin}${orderPath}`;
    const message = buildOrderWhatsAppMessage(
      { ...created.order, items: created.order.items ?? [] },
      store,
      orderPageUrl
    );
    const whatsappUrl = buildWhatsAppLink(store.whatsapp, message);

    return NextResponse.json(
      {
        orderNumber: created.orderNumber,
        status: created.order.status,
        total: created.order.total,
        orderPath,
        whatsappUrl,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
