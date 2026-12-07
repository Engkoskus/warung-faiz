import { NextResponse, type NextRequest } from "next/server";
import { getCurrentTeacher } from "@/lib/auth/teacher-session";
import { listPrintServiceRates } from "@/lib/data/print-services";
import { AppError } from "@/lib/errors";
import { jsonError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const segment = request.nextUrl.searchParams.get("segment");
    if (segment !== "student" && segment !== "teacher") {
      throw new AppError("Kategori layanan tidak valid.", 422);
    }
    if (segment === "teacher" && !(await getCurrentTeacher())) {
      throw new AppError("Masuk sebagai mitra yang disetujui untuk melihat tarif.", 401);
    }
    const rates = await listPrintServiceRates(segment);
    return NextResponse.json(rates, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return jsonError(error);
  }
}
