import { NextResponse, type NextRequest } from "next/server";
import { clearTeacherSession } from "@/lib/auth/teacher-session";
import { assertTrustedOrigin, jsonError } from "@/lib/server/http";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    await clearTeacherSession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
