import type {
  DesignStatus,
  OrderStatus,
  OrderType,
  PaymentStatus,
  PriceStatus,
  ProductKind,
} from "./types";

export const SITE = {
  name: "WARUNG FAIZ",
  slogan: "Pesan Mudah, Belanja Praktis.",
  defaultWhatsapp: "6285139501904",
  currency: "IDR",
} as const;

export const PRINTING_STATUSES: OrderStatus[] = [
  "MENUNGGU_KONFIRMASI",
  "MENUNGGU_FILE",
  "MENUNGGU_PERSETUJUAN_DESAIN",
  "MENUNGGU_PEMBAYARAN",
  "DALAM_PROSES_CETAK",
  "SELESAI",
  "SIAP_DIAMBIL",
  "DIKIRIM",
  "SELESAI_DITERIMA",
  "DIBATALKAN",
];

export const SNACK_STATUSES: OrderStatus[] = [
  "MENUNGGU_KONFIRMASI",
  "MENUNGGU_PEMBAYARAN",
  "DIPROSES",
  "DIKEMAS",
  "SIAP_DIAMBIL",
  "DALAM_PENGIRIMAN",
  "SELESAI",
  "DIBATALKAN",
];

export const DIGITAL_INVITATION_STATUSES: OrderStatus[] = [
  "MENUNGGU_KONFIRMASI",
  "MENUNGGU_PERSETUJUAN_DESAIN",
  "MENUNGGU_PEMBAYARAN",
  "SELESAI",
  "DIBATALKAN",
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  MENUNGGU_KONFIRMASI: "Menunggu konfirmasi",
  MENUNGGU_FILE: "Menunggu file",
  MENUNGGU_PERSETUJUAN_DESAIN: "Menunggu persetujuan desain",
  MENUNGGU_PEMBAYARAN: "Menunggu pembayaran",
  DALAM_PROSES_CETAK: "Dalam proses cetak",
  SELESAI: "Selesai",
  SIAP_DIAMBIL: "Siap diambil",
  DIKIRIM: "Dikirim",
  SELESAI_DITERIMA: "Selesai diterima",
  DIPROSES: "Diproses",
  DIKEMAS: "Dikemas",
  DALAM_PENGIRIMAN: "Dalam pengiriman",
  DIBATALKAN: "Dibatalkan",
};

export const ORDER_STATUS_DESCRIPTION: Record<OrderStatus, string> = {
  MENUNGGU_KONFIRMASI:
    "Pesanan sudah tercatat. Admin akan mengonfirmasi detail pesanan melalui WhatsApp.",
  MENUNGGU_FILE: "Kami menunggu file desain/dokumen dari Anda.",
  MENUNGGU_PERSETUJUAN_DESAIN:
    "Desain sedang disiapkan atau menunggu persetujuan Anda.",
  MENUNGGU_PEMBAYARAN: "Pesanan menunggu pembayaran sesuai instruksi admin.",
  DALAM_PROSES_CETAK: "Pesanan sedang dicetak.",
  SELESAI: "Pesanan telah selesai diproses.",
  SIAP_DIAMBIL: "Pesanan siap diambil di toko.",
  DIKIRIM: "Pesanan sedang dikirim.",
  SELESAI_DITERIMA: "Pesanan telah diterima. Terima kasih!",
  DIPROSES: "Camilan sedang disiapkan.",
  DIKEMAS: "Camilan sedang dikemas.",
  DALAM_PENGIRIMAN: "Pesanan sedang dalam pengiriman.",
  DIBATALKAN: "Pesanan dibatalkan. Hubungi admin bila perlu bantuan.",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Belum dibayar",
  partial: "Dibayar sebagian",
  paid: "Lunas",
  refunded: "Dikembalikan",
};

export const PAYMENT_RECORD_STATUS_LABEL = {
  pending: "Menunggu verifikasi",
  verified: "Terverifikasi",
  rejected: "Ditolak",
  refunded: "Dikembalikan",
} as const;

export const PAYMENT_METHOD_LABEL = {
  transfer: "Transfer bank",
  qris: "QRIS",
  va: "Virtual Account",
  cash: "Tunai saat pengambilan",
} as const;

export const SHIPPING_METHOD_LABEL = {
  pickup: "Ambil sendiri di toko",
  delivery: "Diantar kurir",
} as const;

export const PRODUCT_KIND_LABEL: Record<ProductKind, string> = {
  printing: "Percetakan",
  snack: "Camilan",
  digital_invitation: "Undangan digital",
};

export const DESIGN_STATUS_LABEL: Record<DesignStatus, string> = {
  not_required: "Tidak diperlukan",
  pending: "Menunggu persetujuan",
  approved: "Disetujui",
  revision: "Perlu revisi",
};

export const PRICE_STATUS_LABEL: Record<PriceStatus, string> = {
  not_required: "Tidak diperlukan",
  pending: "Menunggu konfirmasi",
  confirmed: "Harga dikonfirmasi",
};

export function allowedStatusesFor(orderType: OrderType): OrderStatus[] {
  if (orderType === "printing") return PRINTING_STATUSES;
  if (orderType === "snack") return SNACK_STATUSES;
  if (orderType === "digital_invitation") return DIGITAL_INVITATION_STATUSES;
  return Array.from(
    new Set([
      ...PRINTING_STATUSES,
      ...SNACK_STATUSES,
      ...DIGITAL_INVITATION_STATUSES,
    ])
  );
}

export function isFinalStatus(status: OrderStatus): boolean {
  return [
    "SELESAI",
    "SELESAI_DITERIMA",
    "DIBATALKAN",
  ].includes(status);
}

export const PWA_THEME_COLOR = "#f97316";
export const PWA_BACKGROUND_COLOR = "#fffaf5";

/** Batas jumlah per baris pesanan (tetap dibatasi stok produk). */
export const MAX_ORDER_QUANTITY = 5000;
