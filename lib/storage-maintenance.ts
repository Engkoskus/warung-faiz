import fs from "node:fs";
import path from "node:path";
import { getDbMode, getSql } from "@/lib/db";

const IMAGE_PREFIX = "/api/product-images/";
const UUID_FILE = /^[a-f0-9-]{36}\.(?:jpe?g|png|webp|pdf)$/i;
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

function imageNameFromUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith(IMAGE_PREFIX)) return null;
  const name = value.slice(IMAGE_PREFIX.length);
  return name && !name.includes("/") && !name.includes("\\") ? name : null;
}

function oldEnough(filePath: string, graceMs: number): boolean {
  try {
    return Date.now() - fs.statSync(filePath).mtimeMs > graceMs;
  } catch {
    return false;
  }
}

export async function cleanupStorage(options?: {
  apply?: boolean;
  graceHours?: number;
}): Promise<StorageCleanupResult> {
  const apply = options?.apply ?? false;
  const graceHours = options?.graceHours ?? 24;
  const graceMs = graceHours * HOUR_MS;
  const uploadDir = path.join(process.cwd(), ".data", "uploads");
  const imageDir = path.join(process.cwd(), ".data", "product-images");
  const mode = await getDbMode();
  const sql = await getSql();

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

  const uploadRows = await sql.query<Record<string, unknown>>(
    `select id, storage_path, order_id, created_at from uploaded_files`
  );
  const uploads = uploadRows.map<UploadRow>((row) => ({
    id: String(row.id),
    storagePath: String(row.storage_path ?? row.storagePath ?? ""),
    orderId: (row.order_id ?? row.orderId ?? null) as string | null,
    createdAt: String(row.created_at ?? row.createdAt ?? ""),
  }));
  const uploadsByFile = new Map(
    uploads.map((row) => [path.basename(row.storagePath), row] as const)
  );
  const referencedUploadRows = await sql.query<Record<string, unknown>>(
    `select uploaded_file_id from order_items where uploaded_file_id is not null`
  );
  const referencedUploadIds = new Set(
    referencedUploadRows
      .map((row) => row.uploaded_file_id ?? row.uploadedFileId)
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

  if (fs.existsSync(imageDir)) {
    for (const name of fs.readdirSync(imageDir)) {
      if (!PRODUCT_IMAGE_FILE.test(name)) continue;
      if (referencedImages.has(name)) continue;
      const filePath = path.join(imageDir, name);
      if (!oldEnough(filePath, graceMs)) {
        result.skippedFresh += 1;
        continue;
      }
      result.actions.push(`gambar tidak terpakai: product-images/${name}`);
      if (apply) {
        fs.unlinkSync(filePath);
        result.deletedImages += 1;
      }
    }
  }

  if (fs.existsSync(uploadDir)) {
    for (const name of fs.readdirSync(uploadDir)) {
      if (!UUID_FILE.test(name)) continue;
      if (uploadsByFile.has(name)) continue;
      const filePath = path.join(uploadDir, name);
      if (!oldEnough(filePath, graceMs)) {
        result.skippedFresh += 1;
        continue;
      }
      result.actions.push(`file tanpa metadata: uploads/${name}`);
      if (apply) {
        fs.unlinkSync(filePath);
        result.deletedUploads += 1;
      }
    }
  }

  for (const row of uploads) {
    const base = path.basename(row.storagePath);
    const filePath = path.join(uploadDir, base);
    if (!fs.existsSync(filePath)) {
      result.missingFiles += 1;
      result.actions.push(`PERINGATAN metadata tanpa file: ${row.id} (${base})`);
      continue;
    }
    if (row.orderId || referencedUploadIds.has(row.id)) continue;
    const createdAt = new Date(row.createdAt).getTime();
    if (!Number.isFinite(createdAt) || Date.now() - createdAt <= graceMs) {
      result.skippedFresh += 1;
      continue;
    }
    result.actions.push(`unggahan yatim: ${row.id} (${base})`);
    if (apply) {
      fs.unlinkSync(filePath);
      await sql.query(`delete from uploaded_files where id = $1 and order_id is null`, [
        row.id,
      ]);
      result.deletedUploads += 1;
      result.deletedRows += 1;
    }
  }

  return result;
}
