import fs from "node:fs";
import { loadLocalEnv } from "./_env";

loadLocalEnv();

const forceRemote = process.argv.includes("--force");
const hasRemote = Boolean(process.env.DATABASE_URL);

async function resetRemote(): Promise<void> {
  const { getSql } = await import("../lib/db");
  const sql = await getSql();
  const tables = [
    "order_status_history",
    "payments",
    "deliveries",
    "printing_specifications",
    "order_items",
    "uploaded_files",
    "orders",
    "customers",
    "product_variants",
    "products",
    "categories",
    "store_settings",
    "admin_users",
  ];
  for (const table of tables) {
    await sql.execute(`drop table if exists ${table} cascade`);
  }
  console.log("Reset database Supabase selesai (semua tabel dihapus).");
}

async function main(): Promise<void> {
  if (hasRemote && !forceRemote) {
    throw new Error(
      "DATABASE_URL terdeteksi. Reset database remote diblokir demi keamanan. Jalankan dengan --force hanya bila Anda yakin."
    );
  }

  if (hasRemote) {
    await resetRemote();
    return;
  }

  const dataDir = ".data/pglite";
  if (fs.existsSync(dataDir)) {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
  console.log("Reset database lokal PGlite selesai. Database akan dibuat ulang saat aplikasi dijalankan.");
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Reset gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
