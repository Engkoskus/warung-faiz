import { NextResponse, type NextRequest } from "next/server";
import { getCurrentTeacher } from "@/lib/auth/teacher-session";
import { updateTeacherProfile } from "@/lib/data/teachers";
import { AppError } from "@/lib/errors";
import { assertTrustedOrigin, jsonError, readJson } from "@/lib/server/http";
import { teacherProfileSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const teacher = await getCurrentTeacher();
    if (!teacher) throw new AppError("Silakan masuk kembali.", 401);
    const parsed = teacherProfileSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AppError("Data profil tidak valid.", 422);
    await updateTeacherProfile(teacher.id, parsed.data);
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
