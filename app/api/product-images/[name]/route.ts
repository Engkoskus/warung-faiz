import fs from "node:fs";
import { NextResponse, type NextRequest } from "next/server";
import { resolveProductImage } from "@/lib/product-images";
import { jsonError } from "@/lib/server/http";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await context.params;
    const image = resolveProductImage(name);
    if (!image) throw new AppError("Gambar tidak ditemukan.", 404);

    const data = await fs.promises.readFile(image.localPath);
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": image.mimeType,
        "Content-Length": String(data.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
