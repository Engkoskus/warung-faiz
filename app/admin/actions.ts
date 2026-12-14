"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  createProduct,
  deleteInactiveProduct,
  saveCategory,
  toggleCategoryActive,
  toggleProductActive,
  updateProduct,
  updateStoreSettings,
} from "@/lib/data/admin";
import {
  addPayment,
  updateDelivery,
  updateOrderFlags,
  updateOrderStatus,
  updatePaymentStatus,
} from "@/lib/data/orders";
import {
  authenticateAdmin,
  getCurrentAdmin,
} from "@/lib/auth";
import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
} from "@/lib/auth/session";
import { AppError } from "@/lib/errors";
import { rateLimit } from "@/lib/server/http";
import { cleanupStorage } from "@/lib/storage-maintenance";
import { notifyWhatsAppStatus } from "@/lib/notifications/whatsapp";
import { getStoreSettings } from "@/lib/data/catalog";
import {
  categorySchema,
  loginSchema,
  productSchema,
  settingsSchema,
} from "@/lib/validation";

async function currentAdminOrRedirect() {
  const current = await getCurrentAdmin();
  if (!current) redirect("/admin/login");
  return current;
}

function message(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error) return error.message;
  return "Terjadi kendala. Coba lagi.";
}

function errorRedirect(path: string, error: unknown): never {
  redirect(`${path}?error=${encodeURIComponent(message(error))}`);
}

function str(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

function num(form: FormData, key: string, fallback = 0): number {
  const raw = str(form, key);
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function optionalNumber(form: FormData, key: string): number | null {
  const raw = str(form, key);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function bool(form: FormData, key: string): boolean {
  return form.get(key) === "on" || form.get(key) === "true";
}

export async function loginAction(formData: FormData): Promise<void> {
  const parsed = loginSchema.safeParse({
    email: str(formData, "email"),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    redirect("/admin/login?error=Email%20dan%20password%20wajib%20diisi.");
  }

  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "local";
  const limit = rateLimit(`admin-login:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.ok) {
    redirect(
      `/admin/login?error=${encodeURIComponent("Terlalu banyak percobaan masuk. Coba lagi nanti.")}`
    );
  }

  const { result, error } = await authenticateAdmin(
    parsed.data.email,
    parsed.data.password
  );
  if (!result) {
    redirect(`/admin/login?error=${encodeURIComponent(error ?? "Email atau password salah.")}`);
  }

  await setAdminSessionCookie({
    adminId: result.user.id,
    email: result.user.email,
    name: result.user.name,
    role: result.user.role,
    source: result.source,
  });
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await clearAdminSessionCookie();
  redirect("/admin/login");
}

export async function saveProductFormAction(formData: FormData): Promise<void> {
  await currentAdminOrRedirect();
  const id = str(formData, "id");
  const back = id ? `/admin/produk/${id}` : "/admin/produk/baru";

  let variants: unknown = [];
  try {
    variants = JSON.parse(str(formData, "variantsJson") || "[]");
  } catch {
    errorRedirect(back, "Format varian tidak valid.");
  }

  let invitationFields: unknown = [];
  try {
    invitationFields = JSON.parse(
      str(formData, "invitationFieldsJson") || "[]"
    );
  } catch {
    errorRedirect(back, "Format kolom biodata undangan tidak valid.");
  }
  const kind = str(formData, "kind");

  const parsed = productSchema.safeParse({
    name: str(formData, "name"),
    slug: str(formData, "slug"),
    description: str(formData, "description"),
    kind,
    categoryId: str(formData, "categoryId"),
    price: num(formData, "price"),
    compareAtPrice: optionalNumber(formData, "compareAtPrice"),
    costPrice: num(formData, "costPrice"),
    unit: str(formData, "unit") || "pcs",
    imageUrl: str(formData, "imageUrl") || undefined,
    stock: num(formData, "stock"),
    sku: str(formData, "sku") || undefined,
    minOrder: num(formData, "minOrder", 1),
    isActive: bool(formData, "isActive"),
    isFeatured: bool(formData, "isFeatured"),
    metadata: {
      ...(kind === "digital_invitation"
        ? {
            digitalInvitation: {
              demoUrl: str(formData, "invitationDemoUrl"),
              fields: invitationFields,
            },
          }
        : {}),
      dpPolicy:
        str(formData, "dpPolicy") === "always" || str(formData, "dpPolicy") === "none"
          ? str(formData, "dpPolicy")
          : "default",
    },
    variants,
  });
  if (!parsed.success) {
    errorRedirect(back, parsed.error.issues[0]?.message ?? "Data produk tidak valid.");
  }

  try {
    if (id) await updateProduct(id, parsed.data);
    else await createProduct(parsed.data);
  } catch (error) {
    errorRedirect(back, error);
  }

  revalidatePath("/admin/produk");
  revalidatePath("/katalog");
  revalidatePath("/");
  redirect("/admin/produk?ok=Produk%20disimpan.");
}

export async function toggleProductAction(formData: FormData): Promise<void> {
  await currentAdminOrRedirect();
  const id = str(formData, "id");
  try {
    await toggleProductActive(id);
  } catch (error) {
    errorRedirect("/admin/produk", error);
  }
  revalidatePath("/admin/produk");
  revalidatePath("/katalog");
  redirect("/admin/produk?ok=Status%20produk%20diperbarui.");
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  await currentAdminOrRedirect();
  try {
    await deleteInactiveProduct(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/produk", error);
  }
  revalidatePath("/admin/produk");
  revalidatePath("/katalog");
  revalidatePath("/");
  redirect("/admin/produk?ok=Produk%20nonaktif%20dihapus.");
}

export async function saveCategoryAction(formData: FormData): Promise<void> {
  await currentAdminOrRedirect();
  const id = str(formData, "id");
  const back = id ? `/admin/kategori/${id}` : "/admin/kategori";
  const parsed = categorySchema.safeParse({
    name: str(formData, "name"),
    slug: str(formData, "slug"),
    description: str(formData, "description") || undefined,
    kind: str(formData, "kind"),
    icon: str(formData, "icon") || undefined,
    sortOrder: num(formData, "sortOrder"),
    isActive: bool(formData, "isActive"),
  });
  if (!parsed.success) {
    errorRedirect(back, parsed.error.issues[0]?.message ?? "Data kategori tidak valid.");
  }
  try {
    await saveCategory(parsed.data, id || undefined);
  } catch (error) {
    errorRedirect(back, error);
  }
  revalidatePath("/admin/kategori");
  revalidatePath("/katalog");
  redirect("/admin/kategori?ok=Kategori%20disimpan.");
}

export async function toggleCategoryAction(formData: FormData): Promise<void> {
  await currentAdminOrRedirect();
  try {
    await toggleCategoryActive(str(formData, "id"));
  } catch (error) {
    errorRedirect("/admin/kategori", error);
  }
  revalidatePath("/admin/kategori");
  revalidatePath("/katalog");
  redirect("/admin/kategori?ok=Status%20kategori%20diperbarui.");
}

export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  const current = await currentAdminOrRedirect();
  const orderId = str(formData, "orderId");
  const back = `/admin/pesanan/${orderId}`;
  try {
    const updated = await updateOrderStatus(
      orderId,
      str(formData, "status"),
      current.user.email,
      str(formData, "note") || undefined
    );
    const store = await getStoreSettings();
    await notifyWhatsAppStatus(updated, store.storeName);
  } catch (error) {
    errorRedirect(back, error);
  }
  revalidatePath("/admin/pesanan");
  revalidatePath(back);
  redirect(`${back}?ok=Status%20pesanan%20diperbarui.`);
}

export async function updateOrderFlagsAction(formData: FormData): Promise<void> {
  await currentAdminOrRedirect();
  const orderId = str(formData, "orderId");
  const back = `/admin/pesanan/${orderId}`;
  try {
    await updateOrderFlags(orderId, {
      adminNote: str(formData, "adminNote"),
      designStatus: str(formData, "designStatus") || undefined,
      priceStatus: str(formData, "priceStatus") || undefined,
    });
  } catch (error) {
    errorRedirect(back, error);
  }
  revalidatePath(back);
  redirect(`${back}?ok=Catatan%20pesanan%20disimpan.`);
}

export async function addPaymentAction(formData: FormData): Promise<void> {
  const current = await currentAdminOrRedirect();
  const orderId = str(formData, "orderId");
  const back = `/admin/pesanan/${orderId}`;
  try {
    await addPayment(
      orderId,
      {
        amount: num(formData, "amount"),
        method: str(formData, "method") as "transfer" | "qris" | "va" | "cash",
        status: str(formData, "status") as "pending" | "verified" | "rejected" | "refunded",
        reference: str(formData, "reference") || undefined,
        notes: str(formData, "notes") || undefined,
      },
      current.user.email
    );
  } catch (error) {
    errorRedirect(back, error);
  }
  revalidatePath(back);
  redirect(`${back}?ok=Pembayaran%20dicatat.`);
}

export async function updatePaymentStatusAction(formData: FormData): Promise<void> {
  const current = await currentAdminOrRedirect();
  const orderId = str(formData, "orderId");
  const back = `/admin/pesanan/${orderId}`;
  try {
    await updatePaymentStatus(
      str(formData, "paymentId"),
      str(formData, "status") as "pending" | "verified" | "rejected" | "refunded",
      current.user.email
    );
  } catch (error) {
    errorRedirect(back, error);
  }
  revalidatePath(back);
  redirect(`${back}?ok=Status%20pembayaran%20diperbarui.`);
}

export async function updateDeliveryAction(formData: FormData): Promise<void> {
  await currentAdminOrRedirect();
  const orderId = str(formData, "orderId");
  const back = `/admin/pesanan/${orderId}`;
  try {
    await updateDelivery(orderId, {
      courierName: str(formData, "courierName") || undefined,
      trackingNumber: str(formData, "trackingNumber") || undefined,
      notes: str(formData, "deliveryNotes") || undefined,
      markShipped: bool(formData, "markShipped"),
      markDelivered: bool(formData, "markDelivered"),
    });
  } catch (error) {
    errorRedirect(back, error);
  }
  revalidatePath(back);
  redirect(`${back}?ok=Data%20pengiriman%20disimpan.`);
}

export async function saveSettingsAction(formData: FormData): Promise<void> {
  await currentAdminOrRedirect();
  const parsed = settingsSchema.safeParse({
    storeName: str(formData, "storeName"),
    slogan: str(formData, "slogan"),
    whatsapp: str(formData, "whatsapp"),
    address: str(formData, "address") || undefined,
    mapsUrl: str(formData, "mapsUrl") || undefined,
    operationalHours: str(formData, "operationalHours") || undefined,
    bankName: str(formData, "bankName") || undefined,
    bankAccountNumber: str(formData, "bankAccountNumber") || undefined,
    bankAccountName: str(formData, "bankAccountName") || undefined,
    qrisImageUrl: str(formData, "qrisImageUrl") || undefined,
    deliveryFee: num(formData, "deliveryFee"),
    minOrder: num(formData, "minOrder"),
    announcement: str(formData, "announcement") || undefined,
    promoBannerMessages: str(formData, "promoBannerMessages") || undefined,
    promoBannerLink: str(formData, "promoBannerLink") || undefined,
    promoBannerActive: bool(formData, "promoBannerActive"),
  });
  if (!parsed.success) {
    errorRedirect(
      "/admin/pengaturan",
      parsed.error.issues[0]?.message ?? "Pengaturan tidak valid."
    );
  }
  try {
    await updateStoreSettings(parsed.data);
  } catch (error) {
    errorRedirect("/admin/pengaturan", error);
  }
  revalidatePath("/admin/pengaturan");
  revalidatePath("/");
  revalidatePath("/kontak");
  redirect("/admin/pengaturan?ok=Pengaturan%20disimpan.");
}

export async function cleanupStorageAction(): Promise<void> {
  await currentAdminOrRedirect();
  let result: Awaited<ReturnType<typeof cleanupStorage>>;
  try {
    result = await cleanupStorage({ apply: true, graceHours: 24 });
  } catch (error) {
    errorRedirect("/admin/pengaturan", error);
  }
  revalidatePath("/admin/pengaturan");
  const message =
    result.deletedImages + result.deletedUploads + result.deletedRows === 0
      ? "Tidak ada file yatim yang perlu dibersihkan."
      : `Pembersihan selesai: ${result.deletedImages} gambar, ${result.deletedUploads} file upload, ${result.deletedRows} metadata.`;
  redirect(`/admin/pengaturan?ok=${encodeURIComponent(message)}`);
}
