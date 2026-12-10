import test from "node:test";
import assert from "node:assert/strict";
import { buildOrderWhatsAppMessage, buildWhatsAppLink } from "@/lib/orders/helpers";
import type { Order } from "@/lib/types";

const order = {
  id: "o1",
  orderNumber: "WF-261202-TEST",
  customerId: null,
  customerName: "Faiz",
  customerWhatsapp: "6282129960218",
  orderType: "snack",
  status: "MENUNGGU_KONFIRMASI",
  paymentStatus: "unpaid",
  paymentMethod: "cash",
  shippingMethod: "pickup",
  address: null,
  notes: "Ambil sore",
  subtotal: 24000,
  discountTotal: 0,
  shippingCost: 0,
  total: 24000,
  adminNote: null,
  designStatus: "not_required",
  priceStatus: "not_required",
  stockRestored: false,
  source: "web",
  createdAt: "2026-12-02T00:00:00.000Z",
  updatedAt: "2026-12-02T00:00:00.000Z",
  items: [
    {
      id: "oi1",
      orderId: "o1",
      productId: "prd-keripik",
      productName: "Keripik Singkong Pedas",
      productSlug: "keripik-singkong-pedas",
      productKind: "snack",
      variantId: null,
      variantName: "Pedas",
      quantity: 2,
      unitPrice: 12000,
      costPrice: 6500,
      lineTotal: 24000,
      note: null,
      printingSpec: {},
      uploadedFileId: null,
      createdAt: "2026-12-02T00:00:00.000Z",
    },
  ],
} satisfies Order & { items: NonNullable<Order["items"]> };

test("buildWhatsAppLink mengubah nomor menjadi tautan wa.me", () => {
  const link = buildWhatsAppLink("0821-2996-0218", "Halo");
  assert.equal(link, "https://wa.me/082129960218?text=Halo");
});

test("pesan WhatsApp memuat nomor pesanan, item, dan total", () => {
  const message = buildOrderWhatsAppMessage(
    order,
    { storeName: "WARUNG FAIZ", whatsapp: "6282129960218" },
    "https://example.com/pesanan/WF-261202-TEST?token=abc",
    "https://example.com/admin/pesanan/o1"
  );
  assert.match(message, /Nomor pesanan: WF-261202-TEST/);
  assert.match(message, /2x Keripik Singkong Pedas \(Pedas\)/);
  assert.match(message, /Total: Rp\s?24\.000/);
  assert.match(message, /Halaman pesanan: https:\/\/example\.com/);
  assert.match(message, /Tautan konfirmasi admin: https:\/\/example\.com\/admin\/pesanan\/o1/);
  assert.match(message, /Mohon konfirmasi pesanan saya\./);
});

test("pesan WhatsApp memberi tahu admin bahwa biodata undangan ada di detail pesanan", () => {
  const customizedOrder = {
    ...order,
    items: [
      {
        ...order.items[0],
        customization: [
          { key: "nama", label: "Nama mempelai", value: "Ayu & Bima" },
        ],
      },
    ],
  };
  const message = buildOrderWhatsAppMessage(
    customizedOrder,
    { storeName: "WARUNG FAIZ", whatsapp: "6282129960218" },
    "https://example.com/pesanan/WF-261202-TEST?token=abc"
  );
  assert.match(message, /Data undangan: lihat detail pesanan/);
});
