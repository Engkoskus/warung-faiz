import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getSql, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Map<string, string[]>([
  ["application/pdf", [".pdf"]],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", [".docx"]],
  ["image/jpeg", [".jpg", ".jpeg"]],
  ["image/png", [".png"]],
  ["image/webp", [".webp"]],
]);

const BUCKET = "order-files";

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

function extensionFor(name: string, mime: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const allowed = ALLOWED.get(mime) ?? [];
  if (allowed.includes(`.${ext}`)) return `.${ext}`;
  return allowed[0] ?? ".bin";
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
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return hasDocxContents(buffer);
  }
  return false;
}

function hasDocxContents(buffer: Buffer): boolean {
  const minimum = Math.max(0, buffer.length - 65_557);
  let endOfDirectory = -1;
  for (let offset = buffer.length - 22; offset >= minimum; offset -= 1) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) {
      endOfDirectory = offset;
      break;
    }
  }
  if (endOfDirectory < 0) return false;
  const entries = buffer.readUInt16LE(endOfDirectory + 10);
  let offset = buffer.readUInt32LE(endOfDirectory + 16);
  const names = new Set<string>();
  for (let index = 0; index < entries; index += 1) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== 0x02014b50) {
      return false;
    }
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    if (offset + 46 + nameLength > buffer.length) return false;
    names.add(buffer.subarray(offset + 46, offset + 46 + nameLength).toString("utf8"));
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return names.has("[Content_Types].xml") && names.has("word/document.xml");
}

export interface StoredUpload {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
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
      "Format file harus PDF, DOCX, JPG, PNG, atau WebP.",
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
  const safeName = file.name
    .replace(/[^\w.\-() ]+/g, "_")
    .slice(0, 120);
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const storagePath = `${id}${ext}`;

  // Upload ke Supabase Storage
  const supabase = getServiceClient();
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, {
      contentType: mime,
      upsert: false,
    });

  if (uploadError) {
    throw new AppError(
      `Gagal menyimpan file ke storage: ${uploadError.message}`,
      500
    );
  }

  try {
    const sql = await getSql();
    await sql.query(
      `insert into uploaded_files
        (id, original_name, storage_path, mime_type, size_bytes, sha256)
       values ($1,$2,$3,$4,$5,$6)`,
      [id, safeName, storagePath, mime, buffer.length, sha256]
    );
  } catch (error) {
    // Rollback: hapus file dari storage jika insert DB gagal
    await supabase.storage.from(BUCKET).remove([storagePath]);
    throw error;
  }

  return {
    id,
    originalName: safeName,
    mimeType: mime,
    sizeBytes: buffer.length,
    storagePath,
  };
}

export async function deleteUnattachedUpload(fileId: string): Promise<void> {
  const supabase = getServiceClient();
  await withTransaction(async (tx) => {
    const rows = await tx.query<{ id: string; storagePath: string }>(
      `select id, storage_path from uploaded_files
       where id = $1 and order_id is null for update`,
      [fileId]
    );
    const file = rows[0];
    if (!file) {
      throw new AppError(
        "File tidak ditemukan atau sudah terhubung ke pesanan.",
        404
      );
    }
    const { error } = await supabase.storage.from(BUCKET).remove([file.storagePath]);
    if (error) {
      throw new AppError(
        `Gagal menghapus file dari penyimpanan: ${error.message}`,
        500
      );
    }
    const deleted = await tx.query<{ id: string }>(
      "delete from uploaded_files where id = $1 and order_id is null returning id",
      [fileId]
    );
    if (!deleted[0]) throw new AppError("File sudah digunakan oleh pesanan.", 409);
  });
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
  signedUrl: string;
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

  const file = {
    id: String(row.id),
    originalName: String(row.originalName),
    storagePath: String(row.storagePath),
    mimeType: String(row.mimeType),
    sizeBytes: Number(row.sizeBytes),
    orderId: (row.orderId as string | null) ?? null,
  };

  // Buat signed URL dari Supabase Storage (berlaku 5 menit)
  const supabase = getServiceClient();
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(file.storagePath, 300);

  if (error || !data?.signedUrl) {
    throw new AppError("File tidak tersedia di penyimpanan.", 404);
  }

  return { file, signedUrl: data.signedUrl };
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
