"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import {
  savePrintPromotion,
  savePrintServiceRate,
  setPrintPromotionActive,
} from "@/lib/data/print-services";
import { updateTeacherStatus } from "@/lib/data/teachers";
import type { TeacherPartnerStatus } from "@/lib/types";
import {
  printPromotionSchema,
  printServiceRateSchema,
} from "@/lib/validation";

async function requireAdmin() {
  const current = await getCurrentAdmin();
  if (!current) redirect("/admin/login");
  return current.user;
}

function formText(form: FormData, name: string): string {
  return String(form.get(name) ?? "").trim();
}

function formNumber(form: FormData, name: string): number {
  return Number(form.get(name));
}

function fail(path: string, error: unknown): never {
  const message = error instanceof Error ? error.message : "Perubahan gagal disimpan.";
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function updateTeacherStatusAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formText(form, "id");
  const status = formText(form, "status") as TeacherPartnerStatus;
  if (!["pending", "approved", "rejected", "suspended"].includes(status)) {
    fail("/admin/mitra-guru", new AppError("Status mitra tidak valid.", 422));
  }
  try {
    await updateTeacherStatus(id, status, admin.id);
  } catch (error) {
    fail("/admin/mitra-guru", error);
  }
  revalidatePath("/admin/mitra-guru");
  redirect("/admin/mitra-guru?ok=Status%20mitra%20diperbarui.");
}

export async function savePrintRateAction(form: FormData): Promise<void> {
  await requireAdmin();
  const parsed = printServiceRateSchema.safeParse({
    segment: formText(form, "segment"),
    serviceCode: formText(form, "serviceCode"),
    serviceName: formText(form, "serviceName"),
    paperType: formText(form, "paperType"),
    blackWhiteSingle: formNumber(form, "blackWhiteSingle"),
    blackWhiteDuplex: formNumber(form, "blackWhiteDuplex"),
    lightColorSingle: formNumber(form, "lightColorSingle"),
    lightColorDuplex: formNumber(form, "lightColorDuplex"),
    mediumColorSingle: formNumber(form, "mediumColorSingle"),
    mediumColorDuplex: formNumber(form, "mediumColorDuplex"),
    fullColorSingle: formNumber(form, "fullColorSingle"),
    fullColorDuplex: formNumber(form, "fullColorDuplex"),
    finishingPrice: formNumber(form, "finishingPrice"),
    minimumCopies: formNumber(form, "minimumCopies"),
    isActive: form.get("isActive") === "on",
  });
  if (!parsed.success) fail("/admin/tarif-cetak", new AppError("Data tarif tidak valid.", 422));
  try {
    await savePrintServiceRate(parsed.data);
  } catch (error) {
    fail("/admin/tarif-cetak", error);
  }
  revalidatePath("/admin/tarif-cetak");
  revalidatePath("/cetak-siswa");
  revalidatePath("/mitra-guru/dashboard");
  redirect("/admin/tarif-cetak?ok=Tarif%20disimpan.");
}

export async function savePrintPromotionAction(form: FormData): Promise<void> {
  await requireAdmin();
  const parsed = printPromotionSchema.safeParse({
    name: formText(form, "name"),
    serviceCode: formText(form, "serviceCode"),
    discountType: formText(form, "discountType"),
    discountValue: formNumber(form, "discountValue"),
    minimumCopies: formNumber(form, "minimumCopies"),
    validFrom: formText(form, "validFrom"),
    validUntil: formText(form, "validUntil"),
    isActive: form.get("isActive") === "on",
  });
  if (!parsed.success) fail("/admin/promo-cetak", new AppError("Data promo tidak valid.", 422));
  try {
    await savePrintPromotion(parsed.data);
  } catch (error) {
    fail("/admin/promo-cetak", error);
  }
  revalidatePath("/admin/promo-cetak");
  redirect("/admin/promo-cetak?ok=Promo%20disimpan.");
}

export async function togglePrintPromotionAction(form: FormData): Promise<void> {
  await requireAdmin();
  try {
    await setPrintPromotionActive(
      formText(form, "id"),
      form.get("active") === "true"
    );
  } catch (error) {
    fail("/admin/promo-cetak", error);
  }
  revalidatePath("/admin/promo-cetak");
  redirect("/admin/promo-cetak?ok=Status%20promo%20diperbarui.");
}
