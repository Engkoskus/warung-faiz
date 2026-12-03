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
  if (!hasRemote) {
    throw new Error(
      "DATABASE_URL tidak ditemukan. Set DATABASE_URL di .env.local terlebih dahulu."
    );
  }
  if (!forceRemote) {
    throw new Error(
      "DATABASE_URL terdeteksi. Reset database remote diblokir demi keamanan. Jalankan dengan --force hanya bila Anda yakin ingin menghapus SEMUA DATA."
    );
  }
  await resetRemote();
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Reset gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
