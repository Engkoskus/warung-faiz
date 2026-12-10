import type { Order, OrderType, ProductKind, StoreSettings } from "@/lib/types";
import {
  PAYMENT_METHOD_LABEL,
  SHIPPING_METHOD_LABEL,
} from "@/lib/constants";
import { formatIDR } from "@/lib/utils";

export interface MessageOrder extends Omit<Order, "items"> {
  items: NonNullable<Order["items"]>;
}

export function buildOrderWhatsAppMessage(
  order: MessageOrder,
  store: Pick<StoreSettings, "storeName" | "whatsapp">,
  orderPageUrl?: string,
  adminOrderUrl?: string
): string {
  const lines: string[] = [];
  lines.push(`Halo ${store.storeName}.`);
  lines.push("");
  lines.push("Saya ingin mengonfirmasi pesanan.");
  lines.push("");
  lines.push(`Nomor pesanan: ${order.orderNumber}`);
  lines.push(`Nama: ${order.customerName}`);
  lines.push(`Nomor WhatsApp: ${order.customerWhatsapp}`);
  lines.push("");
  lines.push("Daftar produk:");
  for (const item of order.items) {
    const variant = item.variantName ? ` (${item.variantName})` : "";
    const specParts = item.printingSpec
      ? [
          item.printingSpec.paperSize,
          item.printingSpec.material,
          item.printingSpec.colorMode,
          item.printingSpec.sides,
          item.printingSpec.finishing,
        ].filter(Boolean)
      : [];
    const spec = specParts.length ? ` — ${specParts.join(", ")}` : "";
    lines.push(
      `- ${item.quantity}x ${item.productName}${variant}${spec} — ${formatIDR(item.lineTotal)}`
    );
    if (item.customization?.length) {
      lines.push("  Data undangan: lihat detail pesanan.");
    }
  }
  lines.push("");
  lines.push(`Total: ${formatIDR(order.total)}`);
  lines.push(`Metode pembayaran: ${PAYMENT_METHOD_LABEL[order.paymentMethod]}`);
  lines.push(`Metode pengiriman: ${SHIPPING_METHOD_LABEL[order.shippingMethod]}`);
  if (order.shippingMethod === "delivery") {
    lines.push(`Alamat: ${order.address ?? "-"}`);
  }
  if (order.notes) lines.push(`Catatan: ${order.notes}`);
  if (orderPageUrl) {
    lines.push("");
    lines.push(`Halaman pesanan: ${orderPageUrl}`);
  }
  if (adminOrderUrl) {
    lines.push(`Tautan konfirmasi admin: ${adminOrderUrl}`);
  }
  lines.push("");
  lines.push("Mohon konfirmasi pesanan saya.");
  return lines.join("\n");
}

export function buildWhatsAppLink(whatsapp: string, message: string): string {
  const number = whatsapp.replace(/[^\d]/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function orderTypeFromKinds(
  kinds: ProductKind[]
): OrderType {
  const unique = new Set(kinds);
  if (unique.size === 1) return kinds[0];
  return "mixed";
}

export function generateOrderNumber(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `WF-${yy}${mm}${dd}-${suffix}`;
}
