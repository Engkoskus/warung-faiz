import { NextResponse, type NextRequest } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { saveProductImage } from "@/lib/product-images";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
} from "@/lib/server/http";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const current = await getCurrentAdmin();
    if (!current) throw new AppError("Akses admin diperlukan.", 401);

    const limit = rateLimit(
      `product-image:${current.user.id}:${clientIp(request)}`,
      20,
      10 * 60 * 1000
    );
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Terlalu banyak unggahan. Coba lagi nanti." },
        { status: 429 }
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 6 * 1024 * 1024) {
      throw new AppError("Ukuran gambar maksimal 5 MB.", 413);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new AppError("Pilih gambar yang ingin diunggah.", 400);
    }
    const stored = await saveProductImage(file);
    return NextResponse.json(
      {
        url: stored.publicPath,
        size: stored.sizeBytes,
        mimeType: stored.mimeType,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}
