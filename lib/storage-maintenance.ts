import { createClient } from "@supabase/supabase-js";
import { getDbMode, getSql } from "@/lib/db";

const IMAGE_BUCKET = "product-images";
const UPLOAD_BUCKET = "order-files";
const UUID_FILE = /^[a-f0-9-]{36}\.(?:jpe?g|png|webp|pdf|docx)$/i;
const PRODUCT_IMAGE_FILE = /^[a-f0-9-]{36}\.(?:jpe?g|png|webp)$/i;
const HOUR_MS = 60 * 60 * 1000;

interface UploadRow {
  id: string;
  storagePath: string;
  orderId: string | null;
  createdAt: string;
}

export interface StorageCleanupResult {
  mode: string;
  apply: boolean;
  graceHours: number;
  actions: string[];
  deletedImages: number;
  deletedUploads: number;
  deletedRows: number;
  skippedFresh: number;
  missingFiles: number;
  referencedImages: number;
  metadataCount: number;
}

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Konfigurasi Supabase belum lengkap.");
  return createClient(url, key, { auth: { persistSession: false } });
}

function imageNameFromUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  // Support both old /api/product-images/<name> dan public Supabase URL
  const parts = value.split("/");
  const name = parts[parts.length - 1];
  return name && PRODUCT_IMAGE_FILE.test(name) ? name : null;
}

function oldEnough(createdAt: string, graceMs: number): boolean {
  const ts = new Date(createdAt).getTime();
  return Number.isFinite(ts) && Date.now() - ts > graceMs;
}

export async function cleanupStorage(options?: {
  apply?: boolean;
  graceHours?: number;
}): Promise<StorageCleanupResult> {
  const apply = options?.apply ?? false;
  const graceHours = options?.graceHours ?? 24;
  const graceMs = graceHours * HOUR_MS;
  const mode = await getDbMode();
  const sql = await getSql();
  const supabase = getServiceClient();

  // Ambil gambar produk yang masih direferensikan
  const imageRows = await sql.query<Record<string, unknown>>(
    `select image_url as url from products where image_url is not null
     union all
     select image_url as url from categories where image_url is not null
     union all
     select qris_image_url as url from store_settings where qris_image_url is not null`
  );
  const referencedImages = new Set(
    imageRows
      .map((row) => imageNameFromUrl(row.url))
      .filter((name): name is string => Boolean(name))
  );

  // Ambil semua upload dari DB
  const uploadRows = await sql.query<Record<string, unknown>>(
    `select id, storage_path, order_id, created_at from uploaded_files`
  );
  const uploads = uploadRows.map<UploadRow>((row) => ({
    id: String(row.id),
    storagePath: String(row.storagePath ?? row.storage_path ?? ""),
    orderId: (row.orderId ?? row.order_id ?? null) as string | null,
    createdAt: String(row.createdAt ?? row.created_at ?? ""),
  }));
  const uploadsByFile = new Map(
    uploads.map((row) => [row.storagePath.split("/").pop() ?? row.storagePath, row] as const)
  );

  const referencedUploadRows = await sql.query<Record<string, unknown>>(
    `select uploaded_file_id from order_items where uploaded_file_id is not null`
  );
  const referencedUploadIds = new Set(
    referencedUploadRows
      .map((row) => row.uploadedFileId ?? row.uploaded_file_id)
      .filter((id): id is string => typeof id === "string" && id.length > 0)
  );

  const result: StorageCleanupResult = {
    mode,
    apply,
    graceHours,
    actions: [],
    deletedImages: 0,
    deletedUploads: 0,
    deletedRows: 0,
    skippedFresh: 0,
    missingFiles: 0,
    referencedImages: referencedImages.size,
    metadataCount: uploads.length,
  };

  // --- Bersihkan gambar produk dari Supabase Storage ---
  const { data: imageFiles } = await supabase.storage.from(IMAGE_BUCKET).list();
  for (const item of imageFiles ?? []) {
    if (!PRODUCT_IMAGE_FILE.test(item.name)) continue;
    if (referencedImages.has(item.name)) continue;
    const createdAt = item.created_at ?? "";
    if (!oldEnough(createdAt, graceMs)) {
      result.skippedFresh += 1;
      continue;
    }
    result.actions.push(`gambar tidak terpakai: ${IMAGE_BUCKET}/${item.name}`);
    if (apply) {
      await supabase.storage.from(IMAGE_BUCKET).remove([item.name]);
      result.deletedImages += 1;
    }
  }

  // --- Bersihkan file upload dari Supabase Storage ---
  const { data: uploadFiles } = await supabase.storage.from(UPLOAD_BUCKET).list();
  for (const item of uploadFiles ?? []) {
    if (!UUID_FILE.test(item.name)) continue;
    if (uploadsByFile.has(item.name)) continue;
    const createdAt = item.created_at ?? "";
    if (!oldEnough(createdAt, graceMs)) {
      result.skippedFresh += 1;
      continue;
    }
    result.actions.push(`file tanpa metadata: ${UPLOAD_BUCKET}/${item.name}`);
    if (apply) {
      await supabase.storage.from(UPLOAD_BUCKET).remove([item.name]);
      result.deletedUploads += 1;
    }
  }

  // --- Bersihkan metadata DB untuk file yang tidak ada di storage ---
  const storageFileNames = new Set(
    (uploadFiles ?? []).map((f) => f.name)
  );
  for (const row of uploads) {
    const base = row.storagePath.split("/").pop() ?? row.storagePath;
    if (!storageFileNames.has(base)) {
      result.missingFiles += 1;
      result.actions.push(`PERINGATAN metadata tanpa file di storage: ${row.id} (${base})`);
      continue;
    }
    if (row.orderId || referencedUploadIds.has(row.id)) continue;
    if (!oldEnough(row.createdAt, graceMs)) {
      result.skippedFresh += 1;
      continue;
    }
    result.actions.push(`unggahan yatim: ${row.id} (${base})`);
    if (apply) {
      await supabase.storage.from(UPLOAD_BUCKET).remove([base]);
      await sql.query(
        `delete from uploaded_files where id = $1 and order_id is null`,
        [row.id]
      );
      result.deletedUploads += 1;
      result.deletedRows += 1;
    }
  }

  return result;
}
