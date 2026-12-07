import type { Order, StoreSettings } from "@/lib/types";
import { ORDER_STATUS_LABEL } from "@/lib/constants";
import { formatIDR, normalizeWhatsapp } from "@/lib/utils";

export type WhatsAppProvider = "meta" | "fonnte" | "wablas";

interface WhatsAppConfig {
  provider: WhatsAppProvider;
  token: string;
  phoneNumberId?: string;
  apiUrl?: string;
}

function configured(): WhatsAppConfig | null {
  const provider = (
    process.env.WHATSAPP_PROVIDER ??
    (process.env.FONNTE_API_TOKEN ? "fonnte" : "")
  ).toLowerCase();

  if (provider === "meta") {
    const token = process.env.WHATSAPP_API_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    return token && phoneNumberId
      ? { provider: "meta", token, phoneNumberId }
      : null;
  }
  if (provider === "fonnte") {
    const token =
      process.env.WHATSAPP_API_TOKEN ?? process.env.FONNTE_API_TOKEN;
    return token
      ? {
          provider: "fonnte",
          token,
          apiUrl: process.env.WHATSAPP_API_URL,
        }
      : null;
  }
  if (provider === "wablas") {
    const token =
      process.env.WHATSAPP_API_TOKEN ?? process.env.WABLAS_API_TOKEN;
    return token
      ? {
          provider: "wablas",
          token,
          apiUrl: process.env.WHATSAPP_API_URL,
        }
      : null;
  }
  return null;
}

export function isWhatsAppConfigured(): boolean {
  return configured() !== null;
}

async function sendText(
  config: WhatsAppConfig,
  to: string,
  message: string
): Promise<void> {
  const target = normalizeWhatsapp(to);
  if (!/^628\d{7,12}$/.test(target)) return;

  if (config.provider === "meta") {
    const apiUrl =
      config.apiUrl ??
      `https://graph.facebook.com/v22.0/${config.phoneNumberId}/messages`;
    const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
    const templateLanguage =
      process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "en_US";
    const payload = templateName
      ? {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: target,
          type: "template",
          template: {
            name: templateName,
            language: { code: templateLanguage },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: message }],
              },
            ],
          },
        }

      : {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: target,
          type: "text",
          text: { preview_url: false, body: message },
        };
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(`Meta WhatsApp API (${response.status})`);
    }
    return;
  }

  if (config.provider === "fonnte") {
    const response = await fetch(config.apiUrl ?? "https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: config.token,
      },
      body: new URLSearchParams({
        target,
        message,
        countryCode: "62",
      }),
    });
    if (!response.ok) {
      throw new Error(`Fonnte WhatsApp API (${response.status})`);
    }
    return;
  }

  const apiUrl =
    config.apiUrl ?? "https://pati.wablas.com/api/v2/send-message";
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Authorization: config.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      data: [
        {
          phone: target,
          message,
        },
      ],
    }),
  });
  if (!response.ok) {
    throw new Error(`Wablas WhatsApp API (${response.status})`);
  }
}

export async function sendWhatsAppText(to: string, message: string): Promise<void> {
  const config = configured();
  if (!config) {
    throw new Error("Provider WhatsApp belum dikonfigurasi untuk pengiriman pesan.");
  }
  const target = normalizeWhatsapp(to);
  if (!/^628\d{7,12}$/.test(target)) {
    throw new Error("Nomor WhatsApp tujuan tidak valid.");
  }
  await sendText(config, target, message);
}

export function buildNewOrderWhatsAppMessage(
  order: Order,
  storeName: string
): string {
  const lines = [
    `Pesanan baru telah diterima.`,
    ``,
    `Nomor: ${order.orderNumber}`,
    `Nama: ${order.customerName}`,
    `WhatsApp: ${order.customerWhatsapp}`,
    `Total: ${formatIDR(order.total)}`,
    `Metode: ${order.shippingMethod === "delivery" ? "Dikirim" : "Ambil sendiri"}`,
  ];
  if (order.address) lines.push(`Alamat: ${order.address}`);
  lines.push(
    ``,
    `Pesanan sudah tercatat di ${storeName}. Mohon tunggu konfirmasi admin.`
  );
  return lines.join("\n");
}

export function buildAdminOrderWhatsAppMessage(
  order: Order,
  adminOrderUrl: string
): string {
  return [
    `Pesanan baru ${order.orderNumber}`,
    `Pelanggan: ${order.customerName}`,
    `WhatsApp: ${order.customerWhatsapp}`,
    `Total: ${formatIDR(order.total)}`,
    `Lihat pesanan: ${adminOrderUrl}`,
  ].join("\n");
}

export function buildStatusWhatsAppMessage(
  order: Order,
  storeName: string
): string {
  const detailUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/pesanan/${encodeURIComponent(order.orderNumber)}${order.publicToken ? `?token=${encodeURIComponent(order.publicToken)}` : ""}`;
  return [
    `Halo ${order.customerName},`,
    ``,
    `Status pesanan ${order.orderNumber} telah diperbarui menjadi:`,
    `*${ORDER_STATUS_LABEL[order.status]}*`,
    ``,
    `Lihat detail: ${detailUrl}`,
    ``,
    `${storeName}`,
  ].join("\n");
}

export async function notifyWhatsAppNewOrder(input: {
  order: Order;
  store: StoreSettings;
  adminOrderUrl: string;
}): Promise<void> {
  const config = configured();
  if (!config) {
    console.info(
      "[whatsapp] Credentials are missing; automatic WhatsApp notification was skipped."
    );
    return;
  }

  const targets = new Set([
    normalizeWhatsapp(input.store.whatsapp),
    normalizeWhatsapp(input.order.customerWhatsapp),
  ]);

  await Promise.all(
    [...targets].map(async (target) => {
      try {
        const message =
          target === normalizeWhatsapp(input.store.whatsapp)
            ? buildAdminOrderWhatsAppMessage(input.order, input.adminOrderUrl)
            : buildNewOrderWhatsAppMessage(input.order, input.store.storeName);
        await sendText(config, target, message);
      } catch (error) {
        console.error(
          `[whatsapp] Failed to notify ${target} about ${input.order.orderNumber}:`,
          error
        );
      }
    })
  );
}

export async function notifyWhatsAppStatus(
  order: Order,
  storeName = "WARUNG FAIZ"
): Promise<void> {
  const config = configured();
  if (!config) return;

  try {
    await sendText(
      config,
      order.customerWhatsapp,
      buildStatusWhatsAppMessage(order, storeName)
    );
  } catch (error) {
    console.error(
      `[whatsapp] Failed to notify status for ${order.orderNumber}:`,
      error
    );
  }
}
