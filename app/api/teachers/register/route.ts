import { NextResponse, type NextRequest } from "next/server";
import { registerTeacher } from "@/lib/data/teachers";
import { AppError } from "@/lib/errors";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { teacherRegistrationSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`teacher-register:${clientIp(request)}`, 5, 60 * 60 * 1000);
    if (!limit.ok) throw new AppError("Terlalu banyak percobaan. Coba lagi nanti.", 429);
    const parsed = teacherRegistrationSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      throw new AppError("Periksa kembali data pendaftaran.", 422, "VALIDATION_ERROR");
    }
    await registerTeacher(parsed.data);
    return NextResponse.json(
      { message: "Pendaftaran tersimpan dan menunggu verifikasi admin." },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
