import fs from "node:fs/promises";
import path from "node:path";
import { loadLocalEnv } from "./_env";

async function applyMigration(
  execute: (sql: string) => Promise<void>,
  fileName: string
): Promise<void> {
  const file = path.join("supabase", "migrations", fileName);
  const schema = await fs.readFile(file, "utf8");
  await execute(schema);
  console.log(`- ${fileName}`);
}

async function main(): Promise<void> {
  loadLocalEnv();
  const { getDbMode, getSql } = await import("../lib/db");
  const sql = await getSql();
  const mode = await getDbMode();

  // Skema inti + constraint tambahan berlaku untuk Supabase/PostgreSQL.
  await applyMigration((schema) => sql.execute(schema), "0001_schema.sql");
  await applyMigration((schema) => sql.execute(schema), "0004_constraints.sql");
  await applyMigration((schema) => sql.execute(schema), "0005_store_location.sql");
  await applyMigration(
    (schema) => sql.execute(schema),
    "0006_printing_tier_rates.sql"
  );
  await applyMigration(
    (schema) => sql.execute(schema),
    "0007_admin_push_subscriptions.sql"
  );
  await applyMigration(
    (schema) => sql.execute(schema),
    "0008_loyalty_points.sql"
  );
  await applyMigration(
    (schema) => sql.execute(schema),
    "0009_promo_banner.sql"
  );
  await applyMigration(
    (schema) => sql.execute(schema),
    "0010_teacher_student_printing.sql"
  );
  await applyMigration(
    (schema) => sql.execute(schema),
    "0011_print_service_color_tiers.sql"
  );

  // RLS membutuhkan Supabase Auth (auth.uid()) dan role Supabase, jadi hanya
  // dijalankan eksplisit pada mode Supabase.
  if (mode === "supabase" && process.env.MIGRATE_RLS === "true") {
    await applyMigration((schema) => sql.execute(schema), "0002_rls.sql");
    console.log("RLS Supabase diterapkan.");
  } else if (mode === "supabase") {
    console.log(
      "RLS dilewati. Set MIGRATE_RLS=true bila ingin menerapkan 0002_rls.sql."
    );
  }

  console.log(`Migrasi skema selesai (mode: ${mode}).`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Migrasi gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
