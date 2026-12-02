import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { AppError } from "@/lib/errors";

const MAX_BYTES = 5 * 1024 * 1024;
const MIME_EXT = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);
const EXT_MIME = new Map<string, string>([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
]);

function imageDir(): string {
  return path.join(process.cwd(), ".data", "product-images");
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
  const dir = imageDir();
  fs.mkdirSync(dir, { recursive: true });
  await fs.promises.writeFile(path.join(dir, fileName), buffer, { flag: "wx" });

  return {
    fileName,
    publicPath: `/api/product-images/${fileName}`,
    mimeType: mime,
    sizeBytes: buffer.length,
  };
}

export function resolveProductImage(fileName: string): {
  localPath: string;
  mimeType: string;
} | null {
  const base = path.basename(fileName);
  if (base !== fileName) return null;
  const ext = path.extname(base).toLowerCase();
  const mimeType = EXT_MIME.get(ext);
  if (!mimeType) return null;
  if (!/^[a-f0-9-]{36}\.(jpg|jpeg|png|webp)$/i.test(base)) return null;

  const localPath = path.join(imageDir(), base);
  if (!fs.existsSync(localPath)) return null;
  return { localPath, mimeType };
}
