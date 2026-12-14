import type { InvitationAnswer } from "@/lib/invitations/schema";

export type ProductKind = "printing" | "snack" | "digital_invitation";
export type DpPolicy = "default" | "always" | "none";
export type OrderType = ProductKind | "mixed";
export type CustomerSegment = "general" | "teacher" | "student";
export type ShippingMethod = "pickup" | "delivery";
export type PaymentMethod = "transfer" | "qris" | "va" | "cash";
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";
export type DesignStatus = "not_required" | "pending" | "approved" | "revision";
export type PriceStatus = "not_required" | "pending" | "confirmed";
export type PrintColorTier =
  | "blackWhite"
  | "lightColor"
  | "mediumColor"
  | "fullColor";

export interface PrintRateTiers {
  blackWhite: number;
  lightColor: number;
  mediumColor: number;
  fullColor: number;
}

export interface PrintAnalysis {
  pageCount: number;
  blackWhitePages: number;
  lightColorPages: number;
  mediumColorPages: number;
  fullColorPages: number;
}

export type OrderStatus =
  // printing
  | "MENUNGGU_KONFIRMASI"
  | "MENUNGGU_FILE"
  | "MENUNGGU_PERSETUJUAN_DESAIN"
  | "MENUNGGU_PEMBAYARAN"
  | "DALAM_PROSES_CETAK"
  | "SELESAI"
  | "SIAP_DIAMBIL"
  | "DIKIRIM"
  | "SELESAI_DITERIMA"
  // snack
  | "DIPROSES"
  | "DIKEMAS"
  | "DALAM_PENGIRIMAN"
  // shared
  | "DIBATALKAN";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  kind: ProductKind;
  dpPolicy?: DpPolicy;
  icon: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  variantType: string;
  priceDelta: number;
  printingPrices?: PrintRateTiers | null;
  stock: number;
  sku: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  kind: ProductKind;
  dpPolicy?: DpPolicy;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  price: number;
  compareAtPrice: number | null;
  costPrice: number;
  unit: string;
  imageUrl: string | null;
  stock: number;
  sku: string | null;
  minOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  variants: ProductVariant[];
}

export interface StoreSettings {
  id: string;
  storeName: string;
  slogan: string;
  whatsapp: string;
  address: string | null;
  mapsUrl: string | null;
  operationalHours: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountName: string | null;
  qrisImageUrl: string | null;
  deliveryFee: number;
  minOrder: number;
  announcement: string | null;
  promoBannerMessages: string | null;
  promoBannerLink: string | null;
  promoBannerActive: boolean;
  updatedAt: string;
}

export interface PrintingSpec {
  paperSize?: string;
  material?: string;
  colorMode?: string;
  sides?: string;
  finishing?: string;
  designNotes?: string;
  analysis?: PrintAnalysis;
  [key: string]: string | PrintAnalysis | undefined;
}

export interface CartLine {
  key: string;
  productId: string;
  slug: string;
  name: string;
  kind: ProductKind;
  dpPolicy?: DpPolicy;
  imageUrl: string | null;
  unit: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  variantId?: string | null;
  variantName?: string | null;
  printingSpec?: PrintingSpec;
  printAnalysis?: PrintAnalysis;
  uploadId?: string | null;
  uploadName?: string | null;
  customization?: Record<string, string>;
  customizationLabels?: Record<string, string>;
  note?: string;
  stock: number;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  productKind: ProductKind;
  variantId: string | null;
  variantName: string | null;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  lineTotal: number;
  note: string | null;
  customization: InvitationAnswer[];
  printingSpec: PrintingSpec;
  uploadedFileId: string | null;
  createdAt: string;
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  status: "pending" | "verified" | "rejected" | "refunded";
  reference: string | null;
  proofFileId: string | null;
  paidAt: string | null;
  verifiedAt: string | null;
  verifiedBy: string | null;
  notes: string | null;
  gatewayRedirectUrl?: string | null;
  createdAt: string;
}

export interface Delivery {
  id: string;
  orderId: string;
  method: ShippingMethod;
  courierName: string | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistory {
  id: string;
  orderId: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  changedBy: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  publicToken?: string;
  customerId: string | null;
  customerName: string;
  customerWhatsapp: string;
  orderType: OrderType;
  customerSegment?: CustomerSegment;
  teacherPartnerId?: string | null;
  schoolName?: string | null;
  schoolLevel?: string | null;
  studentClass?: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  shippingMethod: ShippingMethod;
  address: string | null;
  notes: string | null;
  subtotal: number;
  discountTotal: number;
  pointsRedeemed: number;
  pointsToEarn: number;
  pointsEarned: number;
  shippingCost: number;
  total: number;
  adminNote: string | null;
  designStatus: DesignStatus;
  priceStatus: PriceStatus;
  stockRestored: boolean;
  source: string;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
  payments?: Payment[];
  delivery?: Delivery | null;
  history?: StatusHistory[];
  paidAmount?: number;
}

export type TeacherPartnerStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

export interface TeacherPartner {
  id: string;
  fullName: string;
  whatsapp: string;
  schoolName: string;
  schoolLevel: "SD" | "SMP" | "SMA" | "SMK";
  schoolAddress: string;
  subject: string | null;
  email: string | null;
  status: TeacherPartnerStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PrintServiceRate {
  id: string;
  segment: "teacher" | "student";
  serviceCode: string;
  serviceName: string;
  paperType: string;
  blackWhiteSingle: number;
  blackWhiteDuplex: number;
  lightColorSingle: number;
  lightColorDuplex: number;
  mediumColorSingle: number;
  mediumColorDuplex: number;
  fullColorSingle: number;
  fullColorDuplex: number;
  finishingPrice: number;
  minimumCopies: number;
  validFrom: string | null;
  validUntil: string | null;
  isActive: boolean;
}

export interface Customer {
  id: string;
  name: string;
  whatsapp: string;
  address: string | null;
  notes: string | null;
  totalOrders: number;
  totalSpent: number;
  loyaltyPoints: number;
  createdAt: string;
  updatedAt: string;
  lastOrderAt?: string | null;
}

export interface UploadedFile {
  id: string;
  orderId: string | null;
  originalName: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  isPrivate: boolean;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin" | "staff";
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSession {
  adminId: string;
  email: string;
  name: string;
  role: AdminUser["role"];
  source: "supabase" | "local";
  expiresAt: number;
}

export interface CartSnapshot {
  version: 1;
  items: CartLine[];
}
