import fs from "node:fs";

/**
 * Memuat .env.local untuk skrip CLI (tsx tidak memuatnya otomatis).
 * Tidak pernah mencetak nilai environment.
 */
export function loadLocalEnv(): void {
  if (!fs.existsSync(".env.local")) return;
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // Biarkan skrip berjalan dengan environment yang sudah tersedia.
  }
}
