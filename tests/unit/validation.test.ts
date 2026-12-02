import test from "node:test";
import assert from "node:assert/strict";
import { checkoutSchema, productSchema } from "@/lib/validation";

const baseCheckout = {
  name: "Faiz",
  whatsapp: "082129960218",
  shippingMethod: "pickup" as const,
  paymentMethod: "cash" as const,
  items: [{ productId: "prd-keripik", quantity: 1 }],
};

test("checkout valid untuk pickup tanpa file", () => {
  const result = checkoutSchema.safeParse(baseCheckout);
  assert.equal(result.success, true);
});

test("checkout menolak delivery tanpa alamat memadai", () => {
  const result = checkoutSchema.safeParse({
    ...baseCheckout,
    shippingMethod: "delivery",
    address: "pendek",
  });
  assert.equal(result.success, false);
});

test("checkout menolak nomor WhatsApp tidak valid", () => {
  const result = checkoutSchema.safeParse({
    ...baseCheckout,
    whatsapp: "123",
  });
  assert.equal(result.success, false);
});

test("checkout percetakan wajib menyetujui estimasi harga", () => {
  const result = checkoutSchema.safeParse({
    ...baseCheckout,
    items: [
      {
        productId: "prd-undangan",
        quantity: 1,
        printingSpec: { paperSize: "A5" },
      },
    ],
  });
  assert.equal(result.success, false);

  const withAgreement = checkoutSchema.safeParse({
    ...baseCheckout,
    agreeEstimate: true,
    items: [
      {
        productId: "prd-undangan",
        quantity: 1,
        printingSpec: { paperSize: "A5" },
      },
    ],
  });
  assert.equal(withAgreement.success, true);
});

test("checkout menolak keranjang kosong", () => {
  const result = checkoutSchema.safeParse({ ...baseCheckout, items: [] });
  assert.equal(result.success, false);
});

test("productSchema menolak stok negatif", () => {
  const result = productSchema.safeParse({
    name: "Produk Uji",
    slug: "produk-uji",
    description: "Deskripsi produk uji minimal sepuluh karakter.",
    kind: "snack",
    categoryId: "cat-camilan",
    price: 10000,
    stock: -1,
  });
  assert.equal(result.success, false);
});
