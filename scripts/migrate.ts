import fs from "node:fs/promises";
import { loadLocalEnv } from "./_env";

async function main(): Promise<void> {
  loadLocalEnv();
  const { getDbMode, getSql } = await import("../lib/db");
  const sql = await getSql();
  const mode = await getDbMode();

  if (mode === "supabase") {
    const schema = await fs.readFile(
      "supabase/migrations/0001_schema.sql",
      "utf8"
    );
    await sql.execute(schema);
  }

  // Mode lokal sudah menerapkan 0001_schema.sql saat koneksi PGlite dibuat.
  console.log(`Migrasi skema selesai (mode: ${mode}).`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Migrasi gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
