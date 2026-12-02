import { loadLocalEnv } from "./_env";

function argValue(name: string, fallback: number): number {
  const prefix = `--${name}=`;
  const raw = process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 24 * 365) {
    throw new Error(`Nilai --${name} tidak valid.`);
  }
  return parsed;
}

async function main(): Promise<void> {
  loadLocalEnv();
  const { cleanupStorage } = await import("../lib/storage-maintenance");
  const apply = process.argv.includes("--apply");
  const graceHours = argValue("hours", 24);
  const result = await cleanupStorage({ apply, graceHours });

  console.log(`Mode database: ${result.mode}`);
  console.log(`Mode: ${apply ? "HAPUS" : "dry-run (tidak ada yang dihapus)"}`);
  console.log(`Batas umur file: ${graceHours} jam`);
  console.log(`Gambar terpakai: ${result.referencedImages}`);
  console.log(`Metadata unggahan: ${result.metadataCount}`);
  if (result.actions.length) {
    for (const action of result.actions.slice(0, 50)) console.log(`- ${action}`);
    if (result.actions.length > 50) {
      console.log(`- ... dan ${result.actions.length - 50} lainnya`);
    }
  } else {
    console.log("Tidak ada file yatim yang memenuhi syarat.");
  }
  console.log(
    `Ringkasan: gambar dihapus=${result.deletedImages}, file upload dihapus=${result.deletedUploads}, ` +
      `metadata dihapus=${result.deletedRows}, dilewati karena masih baru=${result.skippedFresh}, ` +
      `metadata tanpa file=${result.missingFiles}`
  );
  if (!apply) console.log("Jalankan dengan --apply untuk menghapus.");
  if (result.mode === "local") {
    console.log(
      "Catatan: untuk PGlite lokal, jalankan skrip ini saat server dev berhenti (Ctrl+C)."
    );
  }
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(
      "Pembersihan gagal:",
      error instanceof Error ? error.message : error
    );
    process.exit(1);
  });
