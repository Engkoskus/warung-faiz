import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeWhatsapp,
  slugify,
  truncate,
  percentage,
  lineTotal,
  safeImageUrl,
  isValidHttpUrl,
} from "@/lib/utils";
import { orderTypeFromKinds, generateOrderNumber } from "@/lib/orders/helpers";
import {
  createFallbackReply,
  findProductMatches,
} from "@/lib/chat/order-assistant";
import type { Product, StoreSettings } from "@/lib/types";
import {
  buildAdminOrderWhatsAppMessage,
  buildNewOrderWhatsAppMessage,
  buildStatusWhatsAppMessage,
} from "@/lib/notifications/whatsapp";
import {
  discountForPoints,
  maxRedeemablePoints,
  pointsForSpend,
} from "@/lib/loyalty/rules";
import { resolveReorderLine } from "@/lib/orders/reorder";

test("normalizeWhatsapp menormalkan format Indonesia", () => {
  assert.equal(normalizeWhatsapp("0821 2996 0218"), "6282129960218");
  assert.equal(normalizeWhatsapp("+62 821-2996-0218"), "6282129960218");
  assert.equal(normalizeWhatsapp("6282129960218"), "6282129960218");
  assert.equal(normalizeWhatsapp("62082129960218"), "6282129960218");
});

test("slugify menghasilkan slug aman", () => {
  assert.equal(slugify("Cetak Undangan Custom!"), "cetak-undangan-custom");
  assert.equal(slugify("  Kue Kering  "), "kue-kering");
});

test("truncate memotong dengan elipsis", () => {
  assert.equal(truncate("abcdef", 4), "abc…");
  assert.equal(truncate("abc", 4), "abc");
});

test("percentage aman terhadap pembagi nol", () => {
  assert.equal(percentage(25, 100), 25);
  assert.equal(percentage(10, 0), 0);
});

test("lineTotal tidak menghasilkan nilai negatif", () => {
  assert.equal(lineTotal(1500, 3), 4500);
  assert.equal(lineTotal(-100, 3), 0);
  assert.equal(lineTotal(100, -2), 0);
});

test("safeImageUrl hanya menerima path lokal atau URL http(s)", () => {
  assert.equal(safeImageUrl("/images/products/fotokopi.svg"), "/images/products/fotokopi.svg");
  assert.equal(safeImageUrl("//evil.example/x.png"), null);
  assert.equal(safeImageUrl("javascript:alert(1)"), null);
  assert.equal(safeImageUrl("https://example.com/x.png"), "https://example.com/x.png");
  assert.equal(isValidHttpUrl("ftp://example.com"), false);
});

test("orderTypeFromKinds menghasilkan mixed bila beragam", () => {
  assert.equal(orderTypeFromKinds(["printing"]), "printing");
  assert.equal(orderTypeFromKinds(["snack"]), "snack");
  assert.equal(orderTypeFromKinds(["snack", "printing"]), "mixed");
});

test("generateOrderNumber mengikuti format WF-YYMMDD-XXXX", () => {
  const value = generateOrderNumber(new Date("2026-12-02T10:00:00+07:00"));
  assert.match(value, /^WF-261202-[A-HJ-NP-Z2-9]{4}$/);
});

test("asisten pesanan mencocokkan nama produk dari pesan pelanggan", () => {
  const product = {
    id: "p1",
    slug: "keripik-pedas",
    name: "Keripik Pedas",
    description: "Camilan pedas",
    kind: "snack",
    categoryName: "Camilan",
    price: 12000,
    unit: "bungkus",
    stock: 20,
    isActive: true,
    variants: [],
  } as unknown as Product;

  assert.deepEqual(
    findProductMatches("saya mau beli keripik pedas", [product]).map((item) => item.id),
    ["p1"]
  );
});

test("asisten pesanan membuat aksi tambah keranjang untuk camilan", () => {
  const product = {
    id: "p1",
    slug: "keripik-pedas",
    name: "Keripik Pedas",
    description: "Camilan pedas",
    kind: "snack",
    categoryName: "Camilan",
    price: 12000,
    unit: "bungkus",
    stock: 20,
    minOrder: 1,
    isActive: true,
    variants: [],
  } as unknown as Product;
  const settings = {
    deliveryFee: 5000,
  } as StoreSettings;

  const reply = createFallbackReply("tambah 2 keripik pedas", [product], settings);
  assert.equal(reply.actions[0]?.quantity, 2);
  assert.equal(reply.actions[0]?.productId, "p1");
});

test("pesan WhatsApp pesanan memuat nomor, pelanggan, dan total", () => {
  const order = {
    orderNumber: "WF-261206-TEST",
    customerName: "Budi",
    customerWhatsapp: "628123456789",
    total: 25000,
    shippingMethod: "pickup",
  } as import("@/lib/types").Order;

  assert.match(
    buildNewOrderWhatsAppMessage(order, "WARUNG FAIZ"),
    /WF-261206-TEST/
  );
  assert.match(
    buildAdminOrderWhatsAppMessage(order, "https://toko.test/admin/pesanan/1"),
    /Budi/
  );
});

test("pesan WhatsApp status memuat status dan tautan pesanan", () => {
  const order = {
    orderNumber: "WF-261206-TEST",
    customerName: "Budi",
    status: "SIAP_DIAMBIL",
    publicToken: "token123",
  } as import("@/lib/types").Order;

  const message = buildStatusWhatsAppMessage(order, "WARUNG FAIZ");
  assert.match(message, /SIAP_DIAMBIL|Siap diambil/);
  assert.match(message, /WF-261206-TEST/);
  assert.match(message, /token123/);
});

test("poin loyalti mengikuti rasio kumpulkan dan penukaran", () => {
  assert.equal(pointsForSpend(999), 0);
  assert.equal(pointsForSpend(1_000), 10);
  assert.equal(pointsForSpend(10_999), 100);
  assert.equal(maxRedeemablePoints(650, 20_000), 600);
  assert.equal(maxRedeemablePoints(1_000, 7_500), 700);
  assert.equal(discountForPoints(600), 6_000);
});

test("reorder memakai harga dan stok terbaru, lalu membatasi jumlah", () => {
  const item = {
    productName: "Keripik",
    productKind: "snack",
    productId: "p1",
    productSlug: "keripik",
    variantId: null,
    variantName: null,
    quantity: 5,
    unitPrice: 1000,
    note: null,
    printingSpec: {},
  } as unknown as import("@/lib/types").OrderItem;
  const product = {
    id: "p1",
    slug: "keripik",
    name: "Keripik baru",
    kind: "snack",
    imageUrl: null,
    unit: "bungkus",
    price: 2500,
    stock: 2,
    variants: [],
    isActive: true,
  } as unknown as Product;

  const result = resolveReorderLine(item, product);
  assert.equal(result.line?.quantity, 2);
  assert.equal(result.line?.unitPrice, 2500);
  assert.equal(result.quantityAdjusted, true);
});

test("reorder produk cetak membawa spesifikasi tanpa memakai ulang file", () => {
  const item = {
    productName: "Cetak dokumen",
    productKind: "printing",
    productId: "p2",
    productSlug: "cetak-dokumen",
    variantId: null,
    variantName: null,
    quantity: 1,
    unitPrice: 1000,
    note: null,
    printingSpec: { paperSize: "A4" },
    uploadedFileId: "old-upload",
  } as unknown as import("@/lib/types").OrderItem;
  const product = {
    id: "p2",
    slug: "cetak-dokumen",
    name: "Cetak dokumen",
    kind: "printing",
    imageUrl: null,
    unit: "lembar",
    price: 2000,
    stock: 10,
    variants: [],
    isActive: true,
  } as unknown as Product;

  const result = resolveReorderLine(item, product);
  assert.deepEqual(result.line?.printingSpec, { paperSize: "A4" });
  assert.equal(result.line?.uploadId, null);
});
