import { NextResponse } from "next/server";
import { z } from "zod";
import { applyMidtransNotification } from "@/lib/data/orders";
import { AppError } from "@/lib/errors";
import { jsonError, readJson } from "@/lib/server/http";
import {
  getMidtransServerKey,
  mapMidtransStatus,
  verifyMidtransSignature,
} from "@/lib/payments/midtrans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const notificationSchema = z.object({
  order_id: z.string().trim().min(1).max(100),
  status_code: z.string().regex(/^\d{3}$/),
  gross_amount: z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/)
    .refine((value) => Number.isSafeInteger(Number(value))),
  signature_key: z.string().regex(/^[a-f\d]{128}$/i),
  transaction_status: z.string().trim().min(1).max(40),
  transaction_id: z.string().trim().max(100).optional(),
  fraud_status: z.string().trim().max(40).optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await readJson(request);
    const parsed = notificationSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        "Notifikasi Midtrans tidak valid.",
        400,
        "INVALID_NOTIFICATION"
      );
    }

    const notification = parsed.data;
    const serverKey = getMidtransServerKey();
    if (!verifyMidtransSignature(notification, serverKey)) {
      throw new AppError(
        "Signature notifikasi Midtrans tidak valid.",
        403,
        "INVALID_PAYMENT_SIGNATURE"
      );
    }

    await applyMidtransNotification({
      gatewayOrderId: notification.order_id,
      transactionId: notification.transaction_id,
      amount: Number(notification.gross_amount),
      status: mapMidtransStatus(
        notification.transaction_status,
        notification.fraud_status
      ),
    });

    return NextResponse.json(
      { status: "ok" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
