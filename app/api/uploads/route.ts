import { NextResponse, type NextRequest } from "next/server";
import { deleteUnattachedUpload, saveUploadedFile } from "@/lib/storage";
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
    const limit = rateLimit(`upload:${clientIp(request)}`, 15, 10 * 60 * 1000);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Terlalu banyak unggahan. Coba lagi nanti." },
        { status: 429 }
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 12 * 1024 * 1024) {
      throw new AppError("Ukuran file maksimal 10 MB.", 413);
    }
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new AppError("Pilih file yang ingin diunggah.", 400);
    }
    const stored = await saveUploadedFile(file);
    return NextResponse.json(
      {
        id: stored.id,
        name: stored.originalName,
        size: stored.sizeBytes,
        mimeType: stored.mimeType,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`upload-delete:${clientIp(request)}`, 20, 10 * 60 * 1000);
    if (!limit.ok) throw new AppError("Terlalu banyak permintaan. Coba lagi nanti.", 429);
    const fileId = request.nextUrl.searchParams.get("fileId")?.trim();
    if (!fileId || fileId.length > 80) throw new AppError("ID file tidak valid.", 422);
    await deleteUnattachedUpload(fileId);
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
