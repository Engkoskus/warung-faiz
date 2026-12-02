import { loadLocalEnv } from "./_env";

async function main(): Promise<void> {
  loadLocalEnv();
  const { getDbMode, getSql } = await import("../lib/db");
  const { seedIfEmpty } = await import("../lib/db/seed");
  const sql = await getSql();
  const mode = await getDbMode();
  const forceRemote = process.argv.includes("--force");

  if (mode === "supabase" && process.env.SEED_DEMO !== "true" && !forceRemote) {
    throw new Error(
      "Seed demo ke database Supabase diblokir. Set SEED_DEMO=true atau jalankan dengan --force setelah memastikan database bukan produksi."
    );
  }

  await seedIfEmpty(sql, mode === "local");
  console.log(`Seed data demo selesai (mode: ${mode}).`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Seed gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
