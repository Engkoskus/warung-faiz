import { NextResponse, type NextRequest } from "next/server";
import { getCurrentTeacher } from "@/lib/auth/teacher-session";
import { createPrintServiceOrder } from "@/lib/data/print-services";
import { getStoreSettings } from "@/lib/data/catalog";
import { buildWhatsAppLink } from "@/lib/orders/helpers";
import { notifyAdminsOfNewOrder } from "@/lib/notifications/admin-push";
import { AppError } from "@/lib/errors";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { formatIDR } from "@/lib/utils";
import { printServiceOrderSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`print-order:${clientIp(request)}`, 8, 10 * 60 * 1000);
    if (!limit.ok) throw new AppError("Terlalu banyak percobaan. Coba lagi nanti.", 429);
    const parsed = printServiceOrderSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AppError("Periksa kembali data pesanan.", 422);

    const teacher = parsed.data.segment === "teacher"
      ? await getCurrentTeacher()
      : null;
    if (parsed.data.segment === "teacher" && !teacher) {
      throw new AppError("Masuk sebagai mitra guru yang disetujui.", 401);
    }
    const created = await createPrintServiceOrder(
      {
        ...parsed.data,
        whatsapp: teacher?.whatsapp ?? parsed.data.whatsapp,
      },
      teacher?.id
    );
    const orderPath = `/pesanan/${encodeURIComponent(created.orderNumber)}?token=${created.token}`;
    const adminOrderUrl = `${new URL(request.url).origin}/admin/pesanan/${created.orderId}`;
    const store = await getStoreSettings();
    const message = [
      "Halo WARUNG FAIZ, saya ingin mengonfirmasi pesanan cetak.",
      `Nomor pesanan: ${created.orderNumber}`,
      `Kategori: ${parsed.data.segment === "teacher" ? "Mitra Guru" : "Siswa"}`,
      `Estimasi total: ${formatIDR(created.total)}`,
      `Status: Menunggu konfirmasi admin`,
      `${new URL(request.url).origin}${orderPath}`,
    ].join("\n");
    await notifyAdminsOfNewOrder({
      orderNumber: created.orderNumber,
      adminOrderUrl,
    });
    return NextResponse.json(
      {
        orderNumber: created.orderNumber,
        total: created.total,
        orderPath,
        whatsappUrl: buildWhatsAppLink(store.whatsapp, message),
        ...(parsed.data.segment === "teacher" ? { adminOrderUrl } : {}),
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
