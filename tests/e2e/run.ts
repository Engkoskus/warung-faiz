/**
 * Smoke test e2e sederhana tanpa browser.
 * Jalankan server lebih dulu: npm run dev
 * Lalu: npm run test:e2e
 *
 * Tidak membuat pesanan nyata agar data demo tidak tercemar.
 */
const baseUrl = (process.env.E2E_BASE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  ""
);

const checks: Array<{ name: string; run: () => Promise<void> }> = [
  {
    name: "Beranda merespons 200",
    run: async () => {
      const res = await fetch(`${baseUrl}/`, { redirect: "manual" });
      if (res.status !== 200) throw new Error(`status ${res.status}`);
      const html = await res.text();
      if (!html.includes("WARUNG FAIZ")) {
        throw new Error("teks WARUNG FAIZ tidak ditemukan");
      }
    },
  },
  {
    name: "Katalog merespons 200",
    run: async () => {
      const res = await fetch(`${baseUrl}/katalog`, { redirect: "manual" });
      if (res.status !== 200) throw new Error(`status ${res.status}`);
    },
  },
  {
    name: "Endpoint tracking menolak payload kosong",
    run: async () => {
      const res = await fetch(`${baseUrl}/api/track`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: baseUrl,
        },
        body: "{}",
      });
      if (res.status !== 422 && res.status !== 400) {
        throw new Error(`status tak terduga ${res.status}`);
      }
    },
  },
];

async function main(): Promise<void> {
  let failed = 0;
  for (const check of checks) {
    try {
      await check.run();
      console.log(`PASS ${check.name}`);
    } catch (error) {
      failed += 1;
      console.error(
        `FAIL ${check.name}: ${error instanceof Error ? error.message : error}`
      );
    }
  }
  console.log(`\n${checks.length - failed}/${checks.length} pemeriksaan lulus.`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error("E2E gagal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
