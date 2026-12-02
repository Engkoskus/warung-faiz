import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { getSql } from "@/lib/db";
import { AppError } from "@/lib/errors";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Map<string, string[]>([
  ["application/pdf", [".pdf"]],
  ["image/jpeg", [".jpg", ".jpeg"]],
  ["image/png", [".png"]],
  ["image/webp", [".webp"]],
]);

function uploadDir(): string {
  return path.join(process.cwd(), ".data", "uploads");
}

function extensionFor(name: string, mime: string): string {
  const ext = path.extname(name).toLowerCase();
  if (ALLOWED.get(mime)?.includes(ext)) return ext;
  return ALLOWED.get(mime)?.[0] ?? ".bin";
}

function validateMagic(buffer: Buffer, mime: string): boolean {
  if (mime === "application/pdf") {
    return buffer.subarray(0, 5).toString("latin1") === "%PDF-";
  }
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

export interface StoredUpload {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
}

function supabaseStorageConfig():
  | { url: string; key: string; bucket: string }
  | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.STORAGE_BUCKET ?? "order-files";
  if (!url || !key) return null;
  return { url, key, bucket };
}

export async function saveUploadedFile(file: File): Promise<StoredUpload> {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new AppError("File tidak valid.", 400);
  }
  if (file.size === 0) throw new AppError("File kosong.", 400);
  if (file.size > MAX_BYTES) {
    throw new AppError("Ukuran file maksimal 10 MB.", 400, "FILE_TOO_LARGE");
  }
  const mime = file.type.toLowerCase();
  if (!ALLOWED.has(mime)) {
    throw new AppError(
      "Format file harus PDF, JPG, PNG, atau WebP.",
      400,
      "FILE_TYPE"
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateMagic(buffer, mime)) {
    throw new AppError(
      "Isi file tidak sesuai dengan format yang dinyatakan.",
      400,
      "FILE_SIGNATURE"
    );
  }

  const id = randomUUID();
  const ext = extensionFor(file.name, mime);
  const safeName = path
    .basename(file.name)
    .replace(/[^\w.\-() ]+/g, "_")
    .slice(0, 120);
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const sql = await getSql();

  const remote = supabaseStorageConfig();
  let storagePath: string;

  if (remote) {
    storagePath = `orders/${new Date().toISOString().slice(0, 7)}/${id}${ext}`;
    const supabase = createClient(remote.url, remote.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await supabase.storage
      .from(remote.bucket)
      .upload(storagePath, buffer, {
        contentType: mime,
        upsert: false,
      });
    if (error) {
      throw new AppError(
        "Gagal mengunggah file ke penyimpanan. Coba lagi.",
        502,
        "STORAGE_ERROR"
      );
    }
    try {
      await sql.query(
        `insert into uploaded_files
          (id, original_name, storage_path, mime_type, size_bytes, sha256)
         values ($1,$2,$3,$4,$5,$6)`,
        [id, safeName, storagePath, mime, buffer.length, sha256]
      );
    } catch (error) {
      await supabase.storage.from(remote.bucket).remove([storagePath]);
      throw error;
    }
  } else {
    storagePath = `${id}${ext}`;
    fs.mkdirSync(uploadDir(), { recursive: true });
    await fs.promises.writeFile(path.join(uploadDir(), storagePath), buffer, {
      flag: "wx",
    });
    try {
      await sql.query(
        `insert into uploaded_files
          (id, original_name, storage_path, mime_type, size_bytes, sha256)
         values ($1,$2,$3,$4,$5,$6)`,
        [id, safeName, storagePath, mime, buffer.length, sha256]
      );
    } catch (error) {
      await fs.promises.unlink(path.join(uploadDir(), storagePath)).catch(() => {});
      throw error;
    }
  }

  return {
    id,
    originalName: safeName,
    mimeType: mime,
    sizeBytes: buffer.length,
    storagePath,
  };
}

export async function getFileForAuthorizedAccess(
  fileId: string,
  options: {
    isAdmin: boolean;
    orderNumber?: string | null;
    orderToken?: string | null;
  }
): Promise<{
  file: {
    id: string;
    originalName: string;
    storagePath: string;
    mimeType: string;
    sizeBytes: number;
    orderId: string | null;
  };
  redirectUrl?: string;
  localPath?: string;
}> {
  const sql = await getSql();
  const rows = await sql.query<Record<string, unknown>>(
    `select f.*, o.order_number, o.public_token
     from uploaded_files f
     left join orders o on o.id = f.order_id
     where f.id = $1 limit 1`,
    [fileId]
  );
  const row = rows[0];
  if (!row) throw new AppError("File tidak ditemukan.", 404);

  const authorized =
    options.isAdmin ||
    (Boolean(row.orderId) &&
      options.orderNumber &&
      options.orderToken &&
      String(row.orderNumber).toUpperCase() ===
        options.orderNumber.trim().toUpperCase() &&
      String(row.publicToken) === options.orderToken);

  if (!authorized) throw new AppError("Akses file ditolak.", 403);

  const base = {
    id: String(row.id),
    originalName: String(row.originalName),
    storagePath: String(row.storagePath),
    mimeType: String(row.mimeType),
    sizeBytes: Number(row.sizeBytes),
    orderId: (row.orderId as string | null) ?? null,
  };

  const remote = supabaseStorageConfig();
  if (remote) {
    const supabase = createClient(remote.url, remote.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.storage
      .from(remote.bucket)
      .createSignedUrl(base.storagePath, 60);
    if (error || !data?.signedUrl) {
      throw new AppError("Gagal menyiapkan akses file.", 502);
    }
    return { file: base, redirectUrl: data.signedUrl };
  }

  const localPath = path.join(uploadDir(), path.basename(base.storagePath));
  if (!fs.existsSync(localPath)) {
    throw new AppError("File tidak tersedia di penyimpanan.", 404);
  }
  return { file: base, localPath };
}

export async function listOrderFiles(orderId: string) {
  const sql = await getSql();
  const rows = await sql.query<Record<string, unknown>>(
    `select id, original_name, mime_type, size_bytes, created_at
     from uploaded_files where order_id = $1 order by created_at asc`,
    [orderId]
  );
  return rows.map((row) => ({
    id: String(row.id),
    originalName: String(row.originalName),
    mimeType: String(row.mimeType),
    sizeBytes: Number(row.sizeBytes),
    createdAt: String(row.createdAt),
  }));
}
