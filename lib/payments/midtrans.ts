import { createHash, timingSafeEqual } from "node:crypto";
import { AppError } from "@/lib/errors";
import type { PaymentMethod } from "@/lib/types";

export type GatewayPaymentMethod = Extract<PaymentMethod, "qris" | "va">;

interface CreateMidtransTransactionInput {
  orderNumber: string;
  amount: number;
  customerName: string;
  customerPhone: string;
  paymentMethod: GatewayPaymentMethod;
  finishUrl: string;
}

interface MidtransTransactionResponse {
  redirect_url?: unknown;
}

export interface MidtransNotification {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  transaction_id?: string;
  fraud_status?: string;
}

export function isMidtransConfigured(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY?.trim());
}

export function getMidtransServerKey(): string {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!serverKey) {
    throw new AppError(
      "Pembayaran online belum aktif. Silakan hubungi admin.",
      503,
      "PAYMENT_GATEWAY_UNAVAILABLE"
    );
  }
  return serverKey;
}

export function verifyMidtransSignature(
  notification: Pick<
    MidtransNotification,
    "order_id" | "status_code" | "gross_amount" | "signature_key"
  >,
  serverKey: string
): boolean {
  if (!/^[a-f\d]{128}$/i.test(notification.signature_key)) return false;
  const expected = createHash("sha512")
    .update(
      `${notification.order_id}${notification.status_code}${notification.gross_amount}${serverKey}`
    )
    .digest();
  const provided = Buffer.from(notification.signature_key, "hex");
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string
): "pending" | "verified" | "rejected" | "refunded" {
  if (transactionStatus === "settlement") return "verified";
  if (transactionStatus === "capture" && fraudStatus === "accept") {
    return "verified";
  }
  if (transactionStatus === "refund") return "refunded";
  if (["deny", "cancel", "expire"].includes(transactionStatus)) {
    return "rejected";
  }
  return "pending";
}

export async function createMidtransTransaction(
  input: CreateMidtransTransactionInput
): Promise<string> {
  const serverKey = getMidtransServerKey();
  const production = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const baseUrl = production
    ? "https://app.midtrans.com"
    : "https://app.sandbox.midtrans.com";
  const enabledPayments =
    input.paymentMethod === "qris" ? ["qris"] : ["bank_transfer"];

  const response = await fetch(`${baseUrl}/snap/v1/transactions`, {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: input.orderNumber,
        gross_amount: input.amount,
      },
      enabled_payments: enabledPayments,
      customer_details: {
        first_name: input.customerName,
        phone: input.customerPhone,
      },
      callbacks: { finish: input.finishUrl },
    }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });

  if (!response.ok) {
    console.error("[payments] Midtrans Snap request failed", {
      status: response.status,
    });
    throw new AppError(
      "Midtrans belum dapat membuat pembayaran. Pesanan tersimpan, silakan hubungi admin.",
      502,
      "PAYMENT_GATEWAY_ERROR"
    );
  }

  const data = (await response.json()) as MidtransTransactionResponse;
  if (typeof data.redirect_url !== "string") {
    throw new AppError(
      "Midtrans memberikan respons pembayaran yang tidak valid.",
      502,
      "PAYMENT_GATEWAY_INVALID_RESPONSE"
    );
  }

  let redirectUrl: URL;
  try {
    redirectUrl = new URL(data.redirect_url);
  } catch {
    throw new AppError(
      "Midtrans memberikan tautan pembayaran yang tidak valid.",
      502,
      "PAYMENT_GATEWAY_INVALID_RESPONSE"
    );
  }

  const expectedHost = production
    ? "app.midtrans.com"
    : "app.sandbox.midtrans.com";
  if (redirectUrl.protocol !== "https:" || redirectUrl.hostname !== expectedHost) {
    throw new AppError(
      "Midtrans memberikan tautan pembayaran yang tidak valid.",
      502,
      "PAYMENT_GATEWAY_INVALID_RESPONSE"
    );
  }
  return redirectUrl.toString();
}
