import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors";

const MAX_BYTES = 5 * 1024 * 1024;
const MIME_EXT = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const BUCKET = "product-images";

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new AppError(
      "Konfigurasi Supabase Storage belum lengkap (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).",
      500
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

function validateMagic(buffer: Buffer, mime: string): boolean {
  if (mime === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mime === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("latin1") === "RIFF" &&
      buffer.subarray(8, 12).toString("latin1") === "WEBP"
    );
  }
  return false;
}

export interface StoredProductImage {
  fileName: string;
  publicPath: string;
  mimeType: string;
  sizeBytes: number;
}

export async function saveProductImage(file: File): Promise<StoredProductImage> {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new AppError("File gambar tidak valid.", 400);
  }
  if (file.size === 0) throw new AppError("File gambar kosong.", 400);
  if (file.size > MAX_BYTES) {
    throw new AppError("Ukuran gambar maksimal 5 MB.", 400, "FILE_TOO_LARGE");
  }
  const mime = file.type.toLowerCase();
  const ext = MIME_EXT.get(mime);
  if (!ext) {
    throw new AppError(
      "Format gambar harus JPG, PNG, atau WebP.",
      400,
      "FILE_TYPE"
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateMagic(buffer, mime)) {
    throw new AppError(
      "Isi file tidak sesuai dengan format gambar yang dinyatakan.",
      400,
      "FILE_SIGNATURE"
    );
  }

  const fileName = `${randomUUID()}${ext}`;

  const supabase = getServiceClient();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(fileName, buffer, {
      contentType: mime,
      upsert: false,
    });

  if (error) {
    throw new AppError(
      `Gagal menyimpan gambar ke storage: ${error.message}`,
      500
    );
  }

  // Public URL — bucket product-images harus di-set Public di Supabase Dashboard
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(fileName);

  return {
    fileName,
    publicPath: data.publicUrl,
    mimeType: mime,
    sizeBytes: buffer.length,
  };
}

/**
 * resolveProductImage tidak lagi digunakan untuk disk lokal.
 * Gambar produk kini disimpan di Supabase Storage dan diakses via public URL.
 * Fungsi ini tetap ada untuk backward compatibility — selalu return null.
 */
export function resolveProductImage(_fileName: string): null {
  return null;
}
