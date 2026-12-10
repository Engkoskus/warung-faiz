import { NextResponse, type NextRequest } from "next/server";
import {
  createOrder,
  createPendingGatewayPayment,
  markGatewayPaymentFailed,
  saveGatewayPaymentUrl,
} from "@/lib/data/orders";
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
import { notifyAdminsOfNewOrder } from "@/lib/notifications/admin-push";
import { notifyWhatsAppNewOrder } from "@/lib/notifications/whatsapp";
import {
  createMidtransTransaction,
  getMidtransServerKey,
} from "@/lib/payments/midtrans";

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

    const usesGateway =
      parsed.data.paymentMethod === "qris" || parsed.data.paymentMethod === "va";
    if (usesGateway) getMidtransServerKey();

    const created = await createOrder(parsed.data);
    const store = await getStoreSettings();
    const origin = new URL(request.url).origin;
    const orderPath = `/pesanan/${encodeURIComponent(created.orderNumber)}?token=${created.token}`;
    const orderPageUrl = `${origin}${orderPath}`;
    const adminOrderUrl = `${origin}/admin/pesanan/${encodeURIComponent(created.order.id)}`;
    let paymentUrl: string | null = null;
    if (usesGateway) {
      const method = parsed.data.paymentMethod;
      if (method !== "qris" && method !== "va") {
        throw new AppError("Metode pembayaran tidak valid.");
      }
      await createPendingGatewayPayment(
        created.order.id,
        method,
        created.orderNumber
      );
      try {
        paymentUrl = await createMidtransTransaction({
          orderNumber: created.orderNumber,
          amount: created.order.total,
          customerName: created.order.customerName,
          customerPhone: created.order.customerWhatsapp,
          paymentMethod: method,
          finishUrl: orderPageUrl,
        });
        await saveGatewayPaymentUrl(created.orderNumber, paymentUrl);
      } catch (error) {
        await markGatewayPaymentFailed(created.orderNumber);
        throw error;
      }
    }
    const message = buildOrderWhatsAppMessage(
      { ...created.order, items: created.order.items ?? [] },
      store,
      orderPageUrl,
      adminOrderUrl
    );
    const whatsappUrl = buildWhatsAppLink(store.whatsapp, message);
    await notifyAdminsOfNewOrder({
      orderNumber: created.orderNumber,
      adminOrderUrl,
    });
    await notifyWhatsAppNewOrder({
      order: created.order,
      store,
      adminOrderUrl,
    });

    return NextResponse.json(
      {
        orderNumber: created.orderNumber,
        status: created.order.status,
        total: created.order.total,
        pointsRedeemed: created.order.pointsRedeemed,
        pointsToEarn: created.order.pointsToEarn,
        orderPath,
        whatsappUrl,
        paymentUrl,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
