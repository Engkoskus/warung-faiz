import { NextResponse, type NextRequest } from "next/server";
import { createTeacherOtp } from "@/lib/data/teachers";
import { sendWhatsAppText } from "@/lib/notifications/whatsapp";
import { isWhatsAppConfigured } from "@/lib/notifications/whatsapp";
import { AppError } from "@/lib/errors";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { normalizeWhatsapp } from "@/lib/utils";
import { teacherOtpRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`teacher-otp:${clientIp(request)}`, 3, 10 * 60 * 1000);
    if (!limit.ok) throw new AppError("Terlalu banyak permintaan OTP. Tunggu beberapa menit.", 429);
    const parsed = teacherOtpRequestSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AppError("Nomor WhatsApp tidak valid.", 422);
    if (!isWhatsAppConfigured()) {
      throw new AppError(
        "Login OTP belum tersedia. Silakan hubungi admin WARUNG FAIZ.",
        503,
        "WHATSAPP_NOT_CONFIGURED"
      );
    }

    const challenge = await createTeacherOtp(parsed.data.whatsapp);
    if (challenge) {
      await sendWhatsAppText(
        normalizeWhatsapp(parsed.data.whatsapp),
        `Kode masuk Mitra Guru WARUNG FAIZ: ${challenge.code}. Berlaku 10 menit. Jangan bagikan kode ini kepada siapa pun.`
      );
    }
    return NextResponse.json(
      { message: "Jika nomor terdaftar dan disetujui, kode masuk akan dikirim melalui WhatsApp." },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
