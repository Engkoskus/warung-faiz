import test from "node:test";
import assert from "node:assert/strict";
import {
  checkoutSchema,
  printPromotionSchema,
  printServiceOrderSchema,
  productSchema,
  settingsSchema,
  teacherRegistrationSchema,
} from "@/lib/validation";
import {
  digitalInvitationConfigSchema,
  invitationResponsesSchema,
} from "@/lib/invitations/schema";

const baseCheckout = {
  name: "Faiz",
  whatsapp: "082129960218",
  shippingMethod: "pickup" as const,
  paymentMethod: "cash" as const,
  items: [{ productId: "prd-keripik", quantity: 1 }],
};

const baseSettings = {
  storeName: "WARUNG FAIZ",
  slogan: "Pesan Mudah, Belanja Praktis.",
  whatsapp: "082129960218",
  deliveryFee: 0,
  minOrder: 0,
};

test("checkout valid untuk pickup tanpa file", () => {
  const result = checkoutSchema.safeParse(baseCheckout);
  assert.equal(result.success, true);
});

test("checkout menerima QRIS, transfer, dan tunai", () => {
  for (const paymentMethod of ["qris", "transfer", "cash"] as const) {
    const result = checkoutSchema.safeParse({ ...baseCheckout, paymentMethod });
    assert.equal(result.success, true);
  }
});

test("checkout mewajibkan nomor pesanan lama untuk menukar poin", () => {
  const withoutProof = checkoutSchema.safeParse({
    ...baseCheckout,
    pointsToRedeem: 100,
  });
  assert.equal(withoutProof.success, false);

  const verified = checkoutSchema.safeParse({
    ...baseCheckout,
    pointsToRedeem: 100,
    loyaltyOrderNumber: "WF-261206-ABCD",
  });
  assert.equal(verified.success, true);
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

test("checkout validasi analisis cetak harus memiliki file dan batas halaman", () => {
  const analysis = {
    pageCount: 2,
    blackWhitePages: 1,
    lightColorPages: 0,
    mediumColorPages: 1,
    fullColorPages: 0,
  };
  const valid = checkoutSchema.safeParse({
    ...baseCheckout,
    agreeEstimate: true,
    items: [
      {
        productId: "prd-undangan",
        quantity: 1,
        printingSpec: { paperSize: "A5" },
        uploadId: "upload-1",
        printAnalysis: analysis,
      },
    ],
  });
  assert.equal(valid.success, true);

  const withoutFile = checkoutSchema.safeParse({
    ...baseCheckout,
    agreeEstimate: true,
    items: [
      {
        productId: "prd-undangan",
        quantity: 1,
        printingSpec: { paperSize: "A5" },
        printAnalysis: analysis,
      },
    ],
  });
  assert.equal(withoutFile.success, false);

  const tooManyPages = checkoutSchema.safeParse({
    ...baseCheckout,
    agreeEstimate: true,
    items: [
      {
        productId: "prd-undangan",
        quantity: 1,
        printingSpec: { paperSize: "A5" },
        uploadId: "upload-1",
        printAnalysis: { ...analysis, pageCount: 301, blackWhitePages: 300, mediumColorPages: 1 },
      },
    ],
  });
  assert.equal(tooManyPages.success, false);
});

test("checkout membatasi unggahan hingga 15 file", () => {
  const items = Array.from({ length: 16 }, (_, index) => ({
    productId: "prd-undangan",
    quantity: 1,
    printingSpec: { paperSize: "A5" },
    uploadId: `upload-${index}`,
  }));
  const result = checkoutSchema.safeParse({
    ...baseCheckout,
    agreeEstimate: true,
    items,
  });

  assert.equal(result.success, false);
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

test("productSchema menerima varian lama tanpa tarif cetak", () => {
  const result = productSchema.safeParse({
    name: "Produk Uji",
    slug: "produk-uji",
    description: "Deskripsi produk uji minimal sepuluh karakter.",
    kind: "snack",
    categoryId: "cat-camilan",
    price: 10000,
    stock: 0,
    variants: [
      {
        name: "Reguler",
        printingPrices: null,
        stock: 5,
      },
    ],
  });

  assert.equal(result.success, true);
});

test("settings promo mengharuskan pesan ketika banner diaktifkan", () => {
  const emptyPromo = settingsSchema.safeParse({
    ...baseSettings,
    promoBannerActive: true,
  });
  assert.equal(emptyPromo.success, false);

  const validPromo = settingsSchema.safeParse({
    ...baseSettings,
    promoBannerMessages: "Promo pertama\nPromo kedua",
    promoBannerLink: "/katalog",
    promoBannerActive: true,
  });
  assert.equal(validPromo.success, true);
});

test("settings promo membatasi jumlah slide dan menolak tautan berbahaya", () => {
  const tooManySlides = settingsSchema.safeParse({
    ...baseSettings,
    promoBannerMessages: "1\n2\n3\n4\n5\n6",
    promoBannerActive: false,
  });
  assert.equal(tooManySlides.success, false);

  const unsafeLink = settingsSchema.safeParse({
    ...baseSettings,
    promoBannerMessages: "Promo",
    promoBannerLink: "javascript:alert(1)",
    promoBannerActive: true,
  });
  assert.equal(unsafeLink.success, false);
});

test("pendaftaran mitra guru menerima email opsional tetapi memerlukan sekolah", () => {
  const valid = teacherRegistrationSchema.safeParse({
    fullName: "Siti Guru",
    whatsapp: "082129960218",
    schoolName: "SD Contoh",
    schoolLevel: "SD",
    schoolAddress: "Jl. Contoh No. 1",
    email: "",
  });
  assert.equal(valid.success, true);

  const missingSchool = teacherRegistrationSchema.safeParse({
    fullName: "Siti Guru",
    whatsapp: "082129960218",
    schoolLevel: "SD",
    schoolAddress: "Jl. Contoh No. 1",
  });
  assert.equal(missingSchool.success, false);
});

test("pesanan siswa dapat tanpa WhatsApp tetapi harus mengisi identitas minimum", () => {
  const valid = printServiceOrderSchema.safeParse({
    segment: "student",
    serviceCode: "cetak-tugas",
    paperType: "A4",
    studentName: "Ayu",
    schoolName: "SMP Contoh",
    schoolLevel: "SMP",
    studentClass: "8A",
    whatsapp: "",
    uploadId: "upload-1",
    pageCount: 2,
    analysis: {
      pageCount: 2,
      blackWhitePages: 1,
      lightColorPages: 1,
      mediumColorPages: 0,
      fullColorPages: 0,
    },
    copies: 1,
    sides: "single",
  });
  assert.equal(valid.success, true);

  const missingFile = printServiceOrderSchema.safeParse({
    segment: "student",
    serviceCode: "cetak-tugas",
    paperType: "A4",
    studentName: "Ayu",
    schoolName: "SMP Contoh",
    schoolLevel: "SMP",
    studentClass: "8A",
    pageCount: 2,
    analysis: {
      pageCount: 2,
      blackWhitePages: 2,
      lightColorPages: 0,
      mediumColorPages: 0,
      fullColorPages: 0,
    },
    copies: 1,
    sides: "single",
  });
  assert.equal(missingFile.success, false);

  const missingClass = printServiceOrderSchema.safeParse({
    segment: "student",
    serviceCode: "cetak-tugas",
    paperType: "A4",
    studentName: "Ayu",
    schoolName: "SMP Contoh",
    uploadId: "upload-1",
    pageCount: 2,
    analysis: {
      pageCount: 2,
      blackWhitePages: 1,
      lightColorPages: 1,
      mediumColorPages: 0,
      fullColorPages: 0,
    },
    copies: 1,
    sides: "single",
  });
  assert.equal(missingClass.success, false);
});

test("pesanan cetak menolak jumlah halaman yang tidak cocok dengan analisis", () => {
  const result = printServiceOrderSchema.safeParse({
    segment: "student",
    serviceCode: "cetak-tugas",
    paperType: "A4",
    studentName: "Ayu",
    schoolName: "SMP Contoh",
    schoolLevel: "SMP",
    studentClass: "8A",
    pageCount: 3,
    analysis: {
      pageCount: 2,
      blackWhitePages: 1,
      lightColorPages: 1,
      mediumColorPages: 0,
      fullColorPages: 0,
    },
    copies: 1,
    sides: "single",
  });
  assert.equal(result.success, false);
});

test("promo persentase tidak boleh melebihi 100 persen", () => {
  const result = printPromotionSchema.safeParse({
    name: "Promo guru",
    discountType: "percent",
    discountValue: 101,
    minimumCopies: 1,
    isActive: true,
  });
  assert.equal(result.success, false);
});

test("konfigurasi undangan digital menerima demo HTTP(S) dan menolak ID kolom duplikat", () => {
  const field = {
    key: "nama_mempelai",
    label: "Nama mempelai",
    type: "text" as const,
    required: true,
  };
  assert.equal(
    digitalInvitationConfigSchema.safeParse({
      demoUrl: "https://contoh.test/demo",
      fields: [field],
    }).success,
    true
  );
  assert.equal(
    digitalInvitationConfigSchema.safeParse({
      demoUrl: "javascript:alert(1)",
      fields: [field],
    }).success,
    false
  );
  assert.equal(
    digitalInvitationConfigSchema.safeParse({
      demoUrl: "https://contoh.test/demo",
      fields: [field, { ...field, label: "Nama lain" }],
    }).success,
    false
  );
});

test("jawaban form undangan mewajibkan field dan memvalidasi format", () => {
  const responses = invitationResponsesSchema([
    {
      key: "nama",
      label: "Nama",
      type: "text",
      required: true,
    },
    {
      key: "email",
      label: "Email",
      type: "email",
      required: false,
    },
    {
      key: "tanggal",
      label: "Tanggal acara",
      type: "date",
      required: false,
    },
  ]);
  assert.equal(responses.safeParse({ nama: "Ayu" }).success, true);
  assert.equal(responses.safeParse({ nama: "" }).success, false);
  assert.equal(
    responses.safeParse({ nama: "Ayu", email: "bukan-email" }).success,
    false
  );
  assert.equal(
    responses.safeParse({ nama: "Ayu", tanggal: "2026-02-31" }).success,
    false
  );
  assert.equal(responses.safeParse({ nama: "Ayu", lainnya: "data" }).success, false);
});

test("produk undangan digital wajib mempunyai demo dan skema form", () => {
  const product = {
    name: "Undangan digital",
    slug: "undangan-digital",
    description: "Undangan digital dengan tautan demo dan form biodata pemesan.",
    kind: "digital_invitation",
    categoryId: "cat-undangan",
    price: 50000,
    metadata: {
      digitalInvitation: {
        demoUrl: "https://contoh.test/demo",
        fields: [
          {
            key: "nama",
            label: "Nama pemesan",
            type: "text",
            required: true,
          },
        ],
      },
    },
  };
  assert.equal(productSchema.safeParse(product).success, true);
  assert.equal(
    productSchema.safeParse({
      ...product,
      metadata: {},
    }).success,
    false
  );
});
