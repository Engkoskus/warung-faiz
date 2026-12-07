import { NextResponse, type NextRequest } from "next/server";
import { verifyTeacherOtp } from "@/lib/data/teachers";
import { setTeacherSession } from "@/lib/auth/teacher-session";
import { AppError } from "@/lib/errors";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { teacherOtpVerifySchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`teacher-otp-verify:${clientIp(request)}`, 8, 10 * 60 * 1000);
    if (!limit.ok) throw new AppError("Terlalu banyak percobaan kode. Tunggu beberapa menit.", 429);
    const parsed = teacherOtpVerifySchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AppError("Kode OTP harus terdiri dari 6 angka.", 422);
    const partnerId = await verifyTeacherOtp(
      parsed.data.whatsapp,
      parsed.data.code
    );
    if (!partnerId) throw new AppError("Kode salah atau sudah kedaluwarsa.", 401);
    await setTeacherSession(partnerId);
    return NextResponse.json(
      { ok: true, redirectTo: "/mitra-guru/dashboard" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
