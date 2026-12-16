import { z } from "zod";
import { isValidHttpUrl, normalizeWhatsapp } from "@/lib/utils";
import { digitalInvitationConfigSchema } from "@/lib/invitations/schema";

const phoneSchema = z
  .string()
  .trim()
  .min(8, "Nomor WhatsApp wajib diisi.")
  .max(24, "Nomor WhatsApp terlalu panjang.")
  .refine((value) => {
    const normalized = normalizeWhatsapp(value);
    return /^628\d{7,12}$/.test(normalized);
  }, "Nomor WhatsApp tidak valid. Contoh: 0821 2996 0218.");

export const printingSpecSchema = z.object({
  paperSize: z.string().trim().max(80).optional(),
  material: z.string().trim().max(80).optional(),
  colorMode: z.string().trim().max(80).optional(),
  sides: z.string().trim().max(80).optional(),
  finishing: z.string().trim().max(80).optional(),
  designNotes: z.string().trim().max(500).optional(),
});

export const printAnalysisSchema = z
  .object({
    pageCount: z.number().int().min(1).max(300),
    blackWhitePages: z.number().int().min(0).max(300),
    lightColorPages: z.number().int().min(0).max(300),
    mediumColorPages: z.number().int().min(0).max(300),
    fullColorPages: z.number().int().min(0).max(300),
  })
  .refine(
    (analysis) =>
      analysis.blackWhitePages +
        analysis.lightColorPages +
        analysis.mediumColorPages +
        analysis.fullColorPages ===
      analysis.pageCount,
    "Rincian halaman file cetak tidak valid."
  );

const printRateTiersSchema = z.object({
  blackWhite: z.coerce.number().int().min(0).max(100_000_000),
  lightColor: z.coerce.number().int().min(0).max(100_000_000),
  mediumColor: z.coerce.number().int().min(0).max(100_000_000),
  fullColor: z.coerce.number().int().min(0).max(100_000_000),
});

export const checkoutItemSchema = z.object({
  productId: z.string().trim().min(1).max(80),
  variantId: z.string().trim().max(80).nullable().optional(),
  quantity: z.number().int().min(1).max(5000),
  note: z.string().trim().max(300).nullable().optional(),
  printingSpec: printingSpecSchema.nullable().optional(),
  printAnalysis: printAnalysisSchema.optional(),
  uploadId: z.string().trim().max(80).nullable().optional(),
  customization: z.record(z.string(), z.string().max(500)).optional(),
});

export const checkoutSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
    whatsapp: phoneSchema,
    shippingMethod: z.enum(["pickup", "delivery"]),
    paymentMethod: z.enum(["transfer", "qris", "cash"]),
    paymentPlan: z.enum(["dp", "full"]).default("dp"),
    address: z.string().trim().max(400).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    pointsToRedeem: z.number().int().min(0).max(10_000_000).default(0),
    loyaltyOrderNumber: z.string().trim().min(4).max(40).optional(),
    items: z
      .array(checkoutItemSchema)
      .min(1, "Keranjang masih kosong.")
      .max(30, "Maksimal 30 baris produk per pesanan."),
    agreeEstimate: z.boolean().optional(),
    website: z.string().max(0).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.pointsToRedeem > 0 && !data.loyaltyOrderNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["loyaltyOrderNumber"],
        message: "Verifikasi poin dengan nomor pesanan sebelumnya.",
      });
    }
    if (data.shippingMethod === "delivery" && (!data.address || data.address.length < 10)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["address"],
        message: "Alamat pengiriman minimal 10 karakter.",
      });
    }
    const hasPrinting = data.items.some(
      (item) => item.printingSpec || item.printAnalysis || item.uploadId
    );
    if (hasPrinting && data.agreeEstimate !== true) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["agreeEstimate"],
        message: "Konfirmasi bahwa harga cetak bersifat estimasi.",
      });
    }
    if (data.items.some((item) => item.printAnalysis && !item.uploadId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["items"],
        message: "Analisis cetak harus terhubung dengan file yang diunggah.",
      });
    }
    if (data.items.filter((item) => item.uploadId).length > 15) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["items"],
        message: "Maksimal 15 file cetak per pesanan.",
      });
    }
  });

export const loyaltyBalanceSchema = z.object({
  whatsapp: phoneSchema,
  previousOrderNumber: z.string().trim().min(4).max(40),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  whatsapp: phoneSchema,
});

export const trackOrderTokenSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  token: z.string().trim().min(32).max(200),
});

export const teacherRegistrationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  whatsapp: phoneSchema,
  schoolName: z.string().trim().min(2).max(120),
  schoolLevel: z.enum(["SD", "SMP", "SMA", "SMK"]),
  schoolAddress: z.string().trim().min(5).max(300),
  subject: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(120).optional().or(z.literal("")),
});

export const teacherOtpRequestSchema = z.object({
  whatsapp: phoneSchema,
});

export const teacherOtpVerifySchema = z.object({
  whatsapp: phoneSchema,
  code: z.string().trim().regex(/^\d{6}$/),
});

export const teacherProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  schoolName: z.string().trim().min(2).max(120),
  schoolLevel: z.enum(["SD", "SMP", "SMA", "SMK"]),
  schoolAddress: z.string().trim().min(5).max(300),
  subject: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(120).optional().or(z.literal("")),
});

export const printServiceOrderSchema = z.object({
  segment: z.enum(["teacher", "student"]),
  serviceCode: z.string().trim().min(1).max(60),
  paperType: z.string().trim().min(1).max(40),
  studentName: z.string().trim().min(2).max(100).optional(),
  schoolName: z.string().trim().min(2).max(120).optional(),
  schoolLevel: z.enum(["SD", "SMP", "SMA", "SMK"]).optional(),
  studentClass: z.string().trim().max(40).optional(),
  whatsapp: phoneSchema.optional().or(z.literal("")),
  uploadId: z.string().trim().max(80).nullable().optional(),
  pageCount: z.number().int().min(1).max(300),
  analysis: printAnalysisSchema,
  copies: z.number().int().min(1).max(999),
  sides: z.enum(["single", "duplex"]),
  finishing: z.boolean().default(false),
  note: z.string().trim().max(500).optional(),
}).superRefine((data, ctx) => {
  if (data.segment === "student" && !data.studentName) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["studentName"],
      message: "Nama siswa wajib diisi.",
    });
  }
  if (data.segment === "student" && !data.schoolName) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["schoolName"],
      message: "Asal sekolah wajib diisi.",
    });
  }
  if (data.segment === "student" && !data.studentClass) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["studentClass"],
      message: "Kelas wajib diisi.",
    });
  }
  if (data.segment === "student" && !data.uploadId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["uploadId"],
      message: "File wajib diunggah untuk pesanan cetak siswa.",
    });
  }
  if (data.pageCount !== data.analysis.pageCount) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["analysis"],
      message: "Jumlah halaman dan rincian analisis harus sama.",
    });
  }
});

export const printServiceRateSchema = z.object({
  segment: z.enum(["teacher", "student"]),
  serviceCode: z.string().trim().min(1).max(60).regex(/^[a-z0-9-]+$/),
  serviceName: z.string().trim().min(2).max(120),
  paperType: z.string().trim().min(1).max(40),
  blackWhiteSingle: z.coerce.number().int().min(0).max(100_000_000),
  blackWhiteDuplex: z.coerce.number().int().min(0).max(100_000_000),
  lightColorSingle: z.coerce.number().int().min(0).max(100_000_000),
  lightColorDuplex: z.coerce.number().int().min(0).max(100_000_000),
  mediumColorSingle: z.coerce.number().int().min(0).max(100_000_000),
  mediumColorDuplex: z.coerce.number().int().min(0).max(100_000_000),
  fullColorSingle: z.coerce.number().int().min(0).max(100_000_000),
  fullColorDuplex: z.coerce.number().int().min(0).max(100_000_000),
  finishingPrice: z.coerce.number().int().min(0).max(100_000_000),
  minimumCopies: z.coerce.number().int().min(1).max(999),
  isActive: z.boolean(),
});

export const printPromotionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  serviceCode: z.string().trim().max(60).optional().or(z.literal("")),
  discountType: z.enum(["fixed", "percent"]),
  discountValue: z.coerce.number().int().min(1).max(100_000_000),
  minimumCopies: z.coerce.number().int().min(1).max(999),
  validFrom: z.string().trim().optional().or(z.literal("")),
  validUntil: z.string().trim().optional().or(z.literal("")),
  isActive: z.boolean(),
}).superRefine((data, ctx) => {
  if (data.discountType === "percent" && data.discountValue > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["discountValue"],
      message: "Diskon persen maksimal 100.",
    });
  }
  if (data.validFrom && data.validUntil && data.validUntil <= data.validFrom) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["validUntil"],
      message: "Tanggal akhir harus setelah tanggal mulai.",
    });
  }
});

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").max(120),
  password: z.string().min(1).max(200),
});

export const statusUpdateSchema = z.object({
  status: z.string().min(3).max(40),
  note: z.string().trim().max(300).optional(),
});

export const orderNoteSchema = z.object({
  adminNote: z.string().trim().max(1000).optional(),
  designStatus: z.enum(["not_required", "pending", "approved", "revision"]).optional(),
  priceStatus: z.enum(["not_required", "pending", "confirmed"]).optional(),
});

export const paymentSchema = z.object({
  amount: z.coerce.number().int().min(1, "Nominal harus lebih dari 0."),
  method: z.enum(["transfer", "qris", "va", "cash"]),
  status: z.enum(["pending", "verified", "rejected", "refunded"]).default("pending"),
  reference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const deliverySchema = z.object({
  courierName: z.string().trim().max(80).optional(),
  trackingNumber: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(300).optional(),
  markShipped: z.boolean().optional(),
  markDelivered: z.boolean().optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung."),
  description: z.string().trim().max(300).optional(),
  kind: z.enum(["printing", "snack", "digital_invitation"]),
  icon: z.string().trim().max(40).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

const variantInputSchema = z.object({
  id: z.string().trim().max(80).optional(),
  name: z.string().trim().min(1).max(60),
  variantType: z.string().trim().max(40).default("Varian"),
  priceDelta: z.coerce.number().int().min(-1_000_000).max(10_000_000).default(0),
  printingPrices: printRateTiersSchema.nullable().optional(),
  stock: z.coerce.number().int().min(0).max(1_000_000).default(0),
  sku: z.string().trim().max(60).optional(),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Nama produk minimal 2 karakter.").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung."),
  description: z.string().trim().min(10, "Deskripsi minimal 10 karakter.").max(3000),
  kind: z.enum(["printing", "snack", "digital_invitation"]),
  categoryId: z.string().trim().min(1, "Kategori wajib dipilih."),
  price: z.coerce.number().int().min(0).max(100_000_000),
  compareAtPrice: z.coerce.number().int().min(0).max(100_000_000).nullable().optional(),
  costPrice: z.coerce.number().int().min(0).max(100_000_000).default(0),
  unit: z.string().trim().min(1).max(20).default("pcs"),
  imageUrl: z.string().trim().max(500).optional(),
  stock: z.coerce.number().int().min(0).max(1_000_000).default(0),
  sku: z.string().trim().max(60).optional(),
  minOrder: z.coerce.number().int().min(1).max(1000).default(1),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  metadata: z.record(z.string(), z.unknown()).optional(),
  variants: z.array(variantInputSchema).max(50).default([]),
}).superRefine((product, ctx) => {
  if (product.kind !== "digital_invitation") return;
  const config = digitalInvitationConfigSchema.safeParse(
    product.metadata?.digitalInvitation
  );
  if (!config.success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["metadata", "digitalInvitation"],
      message: "URL demo dan minimal satu kolom form undangan wajib diisi dengan benar.",
    });
  }
});

export const stockUpdateSchema = z.object({
  productId: z.string().trim().min(1),
  variantId: z.string().trim().nullable().optional(),
  stock: z.coerce.number().int().min(0).max(1_000_000),
});

export const settingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  slogan: z.string().trim().min(2).max(160),
  whatsapp: phoneSchema,
  address: z.string().trim().max(300).optional(),
  mapsUrl: z.string().trim().max(500).optional(),
  operationalHours: z.string().trim().max(160).optional(),
  bankName: z.string().trim().max(80).optional(),
  bankAccountNumber: z.string().trim().max(60).optional(),
  bankAccountName: z.string().trim().max(100).optional(),
  qrisImageUrl: z.string().trim().max(500).optional(),
  deliveryFee: z.coerce.number().int().min(0).max(1_000_000),
  minOrder: z.coerce.number().int().min(0).max(10_000_000),
  announcement: z.string().trim().max(300).optional(),
  promoBannerMessages: z.string().trim().max(800).optional(),
  promoBannerLink: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine(
      (value) =>
        !value ||
        (value.startsWith("/") && !value.startsWith("//")) ||
        isValidHttpUrl(value),
      "Tautan promo harus berupa path lokal atau URL http(s)."
    ),
  promoBannerActive: z.boolean().default(false),
}).superRefine((data, ctx) => {
  const messages = (data.promoBannerMessages ?? "")
    .split(/\r?\n/)
    .map((message) => message.trim())
    .filter(Boolean);
  if (messages.length > 5) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["promoBannerMessages"],
      message: "Maksimal 5 slide promo.",
    });
  }
  if (messages.some((message) => message.length > 140)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["promoBannerMessages"],
      message: "Setiap pesan promo maksimal 140 karakter.",
    });
  }
  if (data.promoBannerActive && messages.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["promoBannerMessages"],
      message: "Isi minimal satu pesan sebelum mengaktifkan banner promo.",
    });
  }
});
