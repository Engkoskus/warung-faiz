import { NextResponse, type NextRequest } from "next/server";
import { jsonError } from "@/lib/server/http";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Route ini dipertahankan untuk backward-compatibility URL lama.
 * Gambar produk baru langsung menggunakan public URL Supabase Storage.
 * Jika ada URL lama yang masih dipanggil, kembalikan 404 yang jelas.
 */
export async function GET(
  _request: NextRequest,
  _context: { params: Promise<{ name: string }> }
) {
  try {
    throw new AppError(
      "Gambar tidak ditemukan. Gambar produk kini disimpan di Supabase Storage.",
      404
    );
  } catch (error) {
    return jsonError(error);
  }
}
