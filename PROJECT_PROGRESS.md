# PROJECT_PROGRESS --- WARUNG FAIZ

**Terakhir diperbarui:** 2 Desember 2026\
**Status umum:** Fondasi teknis, storefront, dan panel admin inti sudah
tersedia dan terverifikasi lokal (typecheck, build, unit test, dan uji
alur utama).\
**Sumber baseline:** `warung-faiz.zip` yang diaudit pada 2 Desember
2026.\
**Catatan:** Status di bawah berdasarkan pekerjaan pada workspace aktual
dan hasil perintah yang benar-benar dijalankan, bukan asumsi dari arsip
audit.

## Aturan kerja agent

1.  Bekerja pada workspace/folder `warung-faiz` yang sudah ada. Jangan
    scaffold ulang.
2.  Sebelum mengubah file, baca file terkait dan periksa status
    workspace/Git.
3.  Jangan menghapus atau menimpa implementasi yang sudah ada tanpa
    alasan dan persetujuan.
4.  Jangan pernah menampilkan, menyalin, atau mengirim isi `.env.local`
    dan secret.
5.  Jangan mengubah stack tanpa kebutuhan teknis yang dijelaskan.
6.  Setiap tahap harus diimplementasikan, diuji, dan dicatat sebelum
    pindah tahap.
7.  Jangan mengklaim selesai tanpa bukti test/build atau pemeriksaan
    manual yang tercatat.
8.  Jangan melakukan deployment berbayar, membeli domain, atau
    mengaktifkan layanan berbayar tanpa persetujuan pemilik.
9.  Bila API/kuota agent habis, simpan perubahan yang valid, perbarui
    file ini, lalu berhenti dengan aman.
10. Jika kondisi workspace berbeda dari laporan audit, workspace aktual
    lebih diutamakan dan perbedaannya dicatat.

## Ringkasan kondisi awal

### Teridentifikasi ada (belum diverifikasi runtime)

-   Next.js, React, TypeScript, Tailwind CSS.
-   Root layout, global CSS, layout storefront.
-   Komponen logo, header, footer, toast, cart provider, PWA.
-   API: POST orders, POST uploads, POST track, GET files by ID.
-   Modul data catalog/admin/orders.
-   Database PGlite lokal dan PostgreSQL melalui `DATABASE_URL`.
-   Modul auth/session/password.
-   Validasi Zod, helper WhatsApp, storage.
-   Migrasi SQL: schema, RLS, storage.
-   Manifest, service worker, offline page, ikon dan aset produk.
-   Seed data di `lib/db/seed.ts`.

### Belum ditemukan dalam ZIP audit

-   `app/page.tsx` (route root).
-   UI halaman katalog/detail produk.
-   UI keranjang/checkout.
-   UI halaman pelacakan/detail pesanan pelanggan.
-   UI admin/login/dashboard/manajemen.
-   `scripts/migrate.ts`, `scripts/seed.ts`, `scripts/reset.ts`.
-   Folder `tests/` dan test unit/e2e.

### Belum diverifikasi

-   Typecheck/build/dev server.
-   Koneksi database lokal dan Supabase.
-   Penerapan migrasi.
-   Integritas query terhadap skema.
-   Alur checkout end-to-end.
-   Upload dan otorisasi file.
-   Proteksi endpoint admin.
-   Perilaku PWA/offline/installability.
-   Pengujian Android dan desktop.

## Stack yang terdeteksi

-   Next.js `16.4.6`
-   React/React DOM `19.3.1`
-   TypeScript `^5.9.0`
-   Tailwind CSS `^4.3.5`
-   Supabase JS `^2.120.0`
-   `postgres`, PGlite, Zod, Lucide React, `tsx`
-   Playwright Core sebagai dependensi dev

## Keputusan produk yang harus dipertahankan

-   Brand: WARUNG FAIZ
-   Slogan: "Pesan Mudah, Belanja Praktis."
-   Mobile-first PWA website; pelanggan tidak wajib login/install.
-   Warna: oranye utama, putih, navy gelap sekunder.
-   WhatsApp toko: `6282129960218` (dari konfigurasi contoh/proyek).
-   Pelanggan pilih produk, checkout, pesanan disimpan ke database, lalu
    WhatsApp dibuka dengan ringkasan.
-   Status awal: menunggu konfirmasi. Membuka WhatsApp tidak berarti
    pesanan dikonfirmasi/dibayar.
-   Pickup atau kurir.
-   Rencana metode pembayaran: transfer bank, QRIS, tunai saat
    pengambilan. Jangan membuat detail rekening/QRIS palsu.
-   Percetakan mendukung unggah file dan spesifikasi cetak; harga dapat
    perlu konfirmasi admin.
-   Camilan memiliki varian/stok; stok tidak boleh negatif.
-   Laporan membedakan pendapatan, biaya, dan laba.

## Rencana tahap dan status

| Tahap | Pekerjaan | Status |
| --- | --- | --- |
| 0 | Audit workspace, backup, catat baseline, lindungi secret | Selesai. Backup di `C:\Users\enda\Desktop\warung-faiz-backup-20261202-123501`; Git diinisialisasi; secret tidak ditampilkan. |
| 1 | Install dependency, typecheck, build, catat error aktual | Selesai. Error baseline typecheck diperbaiki; build lulus. |
| 2 | Bereskan package scripts; siapkan test runner | Selesai. `scripts/_env.ts`, `migrate.ts`, `seed.ts`, `reset.ts`, folder `tests/` dibuat. |
| 3 | Halaman beranda `/` dan navigasi storefront | Selesai. Beranda, header/footer, navigasi responsif. |
| 4 | Katalog percetakan/camilan, kategori, detail, varian | Selesai. `/katalog`, filter jenis, detail produk, varian, stok. |
| 5 | Cart dan checkout mobile-first | Selesai. `/keranjang` dan `/checkout` dengan validasi. |
| 6 | Checkout API, penyimpanan pesanan, WhatsApp handoff | Selesai dan diuji end-to-end lokal (order `WF-261202-RDXJ`). |
| 7 | Tracking/detail pesanan pelanggan | Selesai. `/lacak` dan `/pesanan/[orderNumber]` dengan token. |
| 8 | Upload file cetak dan akses file aman | API upload/files tersedia dan tervalidasi tipe/ukuran; UI unggah ada di checkout. Pengujian keamanan lanjutan masih disarankan. |
| 9 | Admin auth, dashboard, route protection | Selesai. Login, logout, cookie HttpOnly, proteksi layout, dashboard. |
| 10 | CRUD produk, kategori, varian, stok | Selesai. Daftar/baru/edit produk dan kategori, toggle aktif, varian via editor. |
| 11 | Pengelolaan order, status, file, harga, pembayaran, delivery | Selesai. Detail pesanan, ubah status, flags produksi, catat/verifikasi pembayaran, data pengiriman. |
| 12 | Laporan pendapatan, biaya, laba | Selesai. `/admin/laporan` dengan rentang tanggal, KPI, rekap pembayaran, produk terlaris, nilai stok. |
| 13 | PWA, offline, install, cache update | Aset/komponen PWA tersedia; pengujian installability/offline di perangkat belum dilakukan. |
| 14 | Test unit/integrasi/e2e, security review, QA | 16 unit test lulus; smoke e2e lokal tersedia; security review menyeluruh dan QA perangkat belum selesai. |
| 15 | Deployment dan dokumentasi operasional | Belum dimulai; perlu persetujuan untuk layanan berbayar. |

## Temuan teknis yang harus ditangani

1.  `package.json` memuat script `db:migrate`, `db:seed`, `db:reset`,
    `test`, `test:e2e`; file skrip migrasi/seed/reset dan folder tests
    tidak ditemukan dalam arsip. Sinkronkan script atau implementasikan
    file yang hilang.
2.  `app/` tidak berisi `page.tsx`; buat UI root setelah baseline
    typecheck/build.
3.  Route API tidak menggantikan halaman UI pelanggan/admin.
4.  Periksa validasi file upload, MIME/isi file, batas ukuran, otorisasi
    akses, dan storage privat.
5.  Audit session admin, cookie flags, brute force, CSRF/origin check,
    serta otorisasi server-side seluruh endpoint.
6.  Periksa RLS dan role koneksi PostgreSQL; jangan berasumsi koneksi
    `DATABASE_URL` otomatis tunduk pada RLS.
7.  Pastikan harga dihitung ulang di server dan update stok atomik agar
    stok tidak minus.
8.  Jangan aktifkan auto-migrate/seed demo di produksi tanpa review dan
    backup.
9.  `.env.local` berada di ZIP; jangan pernah menampilkan nilainya.
    Pastikan tidak masuk Git. Rotasi secret jika ada indikasi paparan.

## Langkah pertama agent berikutnya

1.  Buka workspace `warung-faiz` yang aktual dan pastikan ini folder
    proyek yang benar.
2.  Periksa `git status` jika Git tersedia; buat backup/branch sebelum
    perubahan.
3.  Bandingkan struktur workspace aktual dengan inventaris di atas.
4.  Jangan membaca atau mencetak nilai `.env.local`; cukup periksa
    keberadaan variabel yang diperlukan secara aman.
5.  Periksa `package.json`, `next.config.ts`, `tsconfig.json`, dan
    entrypoint.
6.  Jalankan `npm ci` jika diperlukan, kemudian `npm run typecheck` dan
    `npm run build`. Jangan mengasumsikan berhasil.
7.  Catat output/error penting ke bagian "Log pekerjaan terbaru" di
    bawah.
8.  Perbaiki error baseline yang terukur. Jangan langsung membuat banyak
    halaman sebelum tahu apakah proyek dapat dikompilasi.
9.  Setelah baseline stabil, kerjakan Tahap 2 lalu Tahap 3 secara
    incremental.
10. Perbarui status tabel dan catat file yang dibuat/diubah serta hasil
    pengujian.

## Log pekerjaan terbaru

### 2026-12-03 --- Admin mobile card/list khusus

-   `app/globals.css`: global `max-width:100%`, `min-width:0`, `overflow-x:hidden`, `overflow-wrap`, `.admin-card`, `.admin-input`, `.btn`, `.data-table table-layout:fixed`, `.admin-mobile-list`, `.admin-table-desktop`; breakpoint 767px.
-   `app/admin/(panel)/produk/page.tsx`: produk mobile card/list + desktop table hidden on mobile.
-   `app/admin/(panel)/pesanan/page.tsx`: pesanan mobile card/list + desktop table hidden on mobile.
-   `app/admin/(panel)/kategori/page.tsx`: kategori mobile card/list + desktop table hidden on mobile.
-   Mobile admin tetap semantic actions; no data loss. Tabel desktop tetap ada di `md+`.
-   `npm run verify` lulus typecheck + 25 test + build.
-   Runtime mobile overflow belum diuji screenshot/Playwright pada tiga halaman karena admin DB/auth production belum sehat; perlu uji HP 320/375/414px setelah DB `28P01` selesai.

### 2026-12-02 --- Vercel region Singapore `sin1`

-   `vercel.json` (baru): `{ "regions": ["sin1"] }`.
-   Deployment production `dpl_3x2z2bvRHzuerhe4gVcNm7XrS2og` `READY`; `npx vercel inspect` menunjukkan `[sin1]`.
-   Ukur ulang dari workspace:
    -   `/katalog`: `200`, total `1.106581` s vs sebelum `2.183169` s, TTFB `1.089860` s.
    -   `/admin/login`: `200`, total `0.295034` s, TTFB `0.292202` s.
    -   `/`: `200`, total `1.163017` s, TTFB `1.145415` s.
-   Catatan: pengukuran bukan dari user Indonesia/browser asli; perlu Vercel Speed Insights. Region Singapore `sin1` dipilih kompromi user Indonesia + DB Supabase `ap-northeast-1`.
-   DNS/connect/TLS menyumbang di workspace; app `force-dynamic` + query DB tetap penyebab `/katalog` lebih lambat dari `/admin/login`.

### 2026-12-02 --- Perbaiki DATABASE_URL Supabase invalid

-   `lib/db/index.ts`: `normalizeDatabaseUrl()` membersihkan `DATABASE_URL`; percent-encode username/password reserved chars (`/`, `[`, `]`, `@`, `:`, `#`, `%`, `?`, spasi), mendecode lalu re-encode credential yang sudah encoded, dan tidak mencetak secret.
-   Masalah deployed `https://warung-faiz-phi.vercel.app`: `TypeError: Invalid URL` / `ERR_INVALID_URL` pada `getProducts`; penyebab bagian password tidak di-encode di `DATABASE_URL`.
-   `tests/database-url.test.ts` (baru): 4 test untuk connection string khusus, already-encoded, non-URL, dan string kosong.
-   `.env.example` dibuat bersih ASCII; empty file `git` dihapus.
-   Catatan keamanan: connection string lengkap muncul di log; **putar ulang password database Supabase** dan jangan menyalin secret ke chat.
-   `npm run verify` lulus: typecheck, **25 test**, build.
-   Migrasi Supabase tetap manual; Vercel env tetap perlu `DATABASE_URL`, `DATABASE_SSL=require`, `AUTO_MIGRATE=false`, `SEED_DEMO=false`, `AUTH_SECRET`, dan `NEXT_PUBLIC_SITE_URL`, lalu redeploy. Saya tidak bisa set Vercel env tanpa login Vercel.

### 2026-12-02 --- Menu Urutkan diperketat

-   `app/(storefront)/katalog/page.tsx`: `<select name="urut">` memakai `defaultValue={sort ?? ""}` (nilai urutan yang sudah disanitasi) dan bukan query mentah `sortParam`, mengurangi risiko hydration mismatch saat query `?urut=...` tidak valid.
-   Uji Chrome bersih Playwright pada semua pilihan `Urutkan` (`Rekomendasi`, `Terbaru`, `Harga terendah`, `Harga tertinggi`, `Nama A-Z`) lulus tanpa console/page error.
-   Catatan: hydration mismatch pada output sebelumnya dapat berasal dari browser extension yang menambah atribut `bis_skin_checked`, `bis_register`, `__processed_*`. Coba incognito/extension off.
-   Verifikasi: `npm run verify` lulus, 21 test, build lulus.

### 2026-12-02 --- Alamat toko + jam buka ditambahkan

-   **Alamat:** `Jl. jacob ponto No.28, RT.20/RW.6, Sangkanhurip, Kec. Cigandamekar, Kabupaten Kuningan, Jawa Barat 45556`
-   **Jam buka:** `Senin - Minggu pukul 08.00 - 21.00 WIB`
-   **Penyimpanan:** field `store_settings.address` dan `store_settings.operational_hours`.
-   **File dibuat/diubah:**
    -   `supabase/migrations/0005_store_location.sql` (baru): insert/update alamat + jam buka tanpa mengubah pengaturan lain.
    -   `scripts/migrate.ts`: menerapkan `0005_store_location.sql`.
    -   `lib/db/seed.ts`: seed alamat + jam buka untuk database baru; pengaturan admin yang sudah ada tidak ditimpa oleh seed.
    -   `lib/data/catalog.ts`: fallback alamat + jam buka bila baris settings tidak ada.
-   **Tampil di:** halaman `/kontak`, footer, dan admin `/admin/pengaturan`; bisa diedit manual di admin.
-   **Cara update database yang sudah jalan:** `npm run db:migrate`.
-   **Uji browser nyata:** menyimpan melalui form admin lulus; alamat + jam buka tampil di `/kontak`.
-   **Verifikasi:** `npm run verify` --- typecheck lulus, 21 test lulus, build lulus.

### 2026-12-02 --- Uji upload browser + pembersihan file yatim

-   **Tahap:** 8, 14, dan 15.
-   **Hasil uji browser nyata (Playwright Chrome):**
    -   Login admin lulus tanpa menampilkan kredensial.
    -   Upload gambar produk dari form admin → `.data/product-images/<uuid>.png`, pratinjau lokal lulus, API gambar status 200.
    -   Upload file pelanggan `PDF` → `.data/uploads/<uuid>.pdf`, metadata DB lulus.
    -   File pelanggan tanpa izin ditolak `403`; admin dapat membuka; `?download=1` menghasilkan `Content-Disposition: attachment` dengan nama asli.
    -   Upload gambar tanpa login ditolak `401`; upload origin asing ditolak `403`; path traversal gambar ditolak.
    -   Seluruh smoke Playwright yang dibuat temporer lulus dan artifact test dibersihkan.
-   **Pembersihan file yatim ditambahkan:**
    -   `lib/storage-maintenance.ts` (baru): scan aman, hanya file tidak terpakai/unggahan `order_id IS NULL` yang lebih lama dari 24 jam; file masih baru, file terhubung produk/pesanan, dan metadata tanpa file tidak dihapus; juga mengecek `order_items.uploaded_file_id`.
    -   `scripts/cleanup-storage.ts` direfactor memakai `lib/storage-maintenance.ts`. `npm run storage:cleanup` = dry-run; `npm run storage:cleanup:apply` = hapus. `--hours=N` mengubah batas umur. Untuk PGlite lokal, jalankan saat server dev berhenti.
    -   `app/admin/actions.ts`: `cleanupStorageAction` admin-only.
    -   `app/admin/(panel)/pengaturan/page.tsx`: kartu **Penyimpanan file**, jumlah kandidat, path lokal, tombol **Bersihkan file yatim**.
    -   Penggantian gambar produk otomatis meninggalkan file lama tidak terpakai; file lama hilang setelah >24 jam saat pembersihan dijalankan.
-   **Hasil uji pembersihan:**
    -   Browser admin: gambar yatim + file upload tanpa metadata >24 jam dihapus; banner hasil tampil.
    -   Uji terpisah pada PGlite temporer: unggahan yatim lama + metadata dihapus; temp directory dibersihkan.
-   **Perintah pengujian dan hasil:** `npm run verify` --- **typecheck lulus, 21 test lulus, build lulus**.
-   **Catatan penting:** database PGlite lokal sempat rusak karena proses dev dihentikan paksa saat uji. Folder rusak dibackup di `C:\\Users\\enda\\Desktop\\warung-faiz-db-rusak-20261202-1446`, database lokal `.data/pglite` dibuat ulang + seed, file `.data/uploads` dan `.data/product-images` tidak sengaja dihapus. Hindari membunuh proses PGlite; pakai Ctrl+C. Jangan jalankan script PGlite bersamaan dengan server dev pada database yang sama.
-   **Tahap berikutnya:** security review lanjutan (origin/CSRF, rate limit, sesi, Supabase RLS) dan QA PWA/mobile.
-   **Masalah tersisa:** metadata tanpa file hanya dilaporkan, tidak otomatis dihapus; pembersihan tetap manual/admin, bukan cron.

### 2026-12-02 --- Skema database diperketat dan file bisa diunduh

-   **Tahap:** 6, 8, dan 14.
-   **File dibuat/diubah:**
    -   `supabase/migrations/0001_schema.sql`: constraint status pesanan, riwayat status, MIME/ukuran/hash file, jumlah spesifikasi cetak, indeks email admin.
    -   `supabase/migrations/0004_constraints.sql` (baru): constraint yang sama untuk database yang sudah berjalan, idempoten.
    -   `supabase/migrations/0003_storage.sql`: dijadikan no-op karena Supabase Storage tidak dipakai.
    -   `scripts/migrate.ts`: menerapkan `0001_schema.sql` + `0004_constraints.sql`; RLS Supabase opsional lewat `MIGRATE_RLS=true`.
    -   `app/api/files/[id]/route.ts`: mendukung `?download=1` dengan `Content-Disposition: attachment`.
    -   `app/admin/(panel)/pesanan/[id]/page.tsx` dan halaman pesanan pelanggan: tombol **Unduh file**.
-   **Ringkasan perubahan:**
    -   Skema database divalidasi pada PGlite kosong: 13 tabel inti dan 5 constraint tambahan berhasil dibuat.
    -   File pelanggan tetap disimpan lokal di `.data/uploads`; admin dapat mengunduhnya langsung ke perangkat.
    -   File tetap bisa dilihat inline lewat tombol **Lihat file**.
-   **Perintah pengujian dan hasil:**
    -   `npm run db:migrate` --- lulus, menerapkan `0001` dan `0004`.
    -   Uji skema pada PGlite kosong --- `SCHEMA_OK tables=13 constraints=5`.
    -   `npm run typecheck` --- lulus.
    -   `npm test` --- **21 test lulus, 0 gagal**.
    -   `npm run build` --- lulus.
-   **Masalah tersisa:** pembersihan file upload lama/orphan dan pengujian unduhan lewat browser belum dilakukan.
-   **Tahap berikutnya:** uji tombol unduh di browser dan buat mekanisme pembersihan file yang tidak lagi terhubung ke pesanan.

### 2026-12-02 --- Penyimpanan file selalu lokal (tanpa Supabase Storage)

-   **Tahap:** 8, 10, dan 14.
-   **File dibuat/diubah:**
    -   `lib/storage.ts`: menghapus cabang Supabase Storage; file pelanggan selalu ditulis ke `.data/uploads`.
    -   `lib/product-images.ts` (baru): validasi dan penyimpanan gambar produk lokal di `.data/product-images`.
    -   `app/api/admin/product-image/route.ts` (baru): unggah gambar produk, khusus admin.
    -   `app/api/product-images/[name]/route.ts` (baru): menyajikan gambar produk lokal.
    -   `app/api/files/[id]/route.ts`: hanya membaca file lokal.
    -   `components/admin/product-form.tsx`: input unggah gambar + pratinjau, URL tetap bisa dipakai.
    -   `.env.example`: menegaskan `SUPABASE_SERVICE_ROLE_KEY`/`STORAGE_BUCKET` tidak dipakai.
    -   `tests/unit/product-images.test.ts` (baru): 2 test penyimpanan lokal dan validasi gambar.
-   **Ringkasan perubahan:**
    -   File upload pelanggan **tidak lagi dikirim ke Supabase Storage**, meskipun environment Supabase terisi.
    -   Gambar produk baru dapat diunggah langsung dari panel admin dan disimpan di disk lokal server.
    -   Metadata file tetap dicatat di database untuk menghubungkan file dengan pesanan/produk.
    -   Lokasi penyimpanan: `.data/uploads` dan `.data/product-images` (sudah diabaikan Git).
-   **Perintah pengujian dan hasil:**
    -   `npm run typecheck` --- lulus.
    -   `npm test` --- **21 test lulus, 0 gagal**.
    -   `npm run build` --- lulus; route `/api/admin/product-image` dan `/api/product-images/[name]` terdaftar.
-   **Catatan penting:**
    -   Penyimpanan lokal memerlukan disk yang persisten. Pada platform serverless seperti Vercel, file lokal bisa hilang saat instance didaur ulang; gunakan VPS/hosting dengan volume persisten jika file harus permanen.
    -   Metadata masih berada di database yang dikonfigurasi. Jika ingin database juga lokal, jangan isi `DATABASE_URL` agar aplikasi memakai PGlite di `.data/pglite`.
-   **Tahap berikutnya:** uji unggah gambar produk dan file pelanggan lewat browser, lalu audit pembersihan file lama/orphan.

### 2026-12-02 --- Pemulihan nomor pesanan pelanggan

-   **Tahap:** 7 dan 14 (tracking pelanggan dan pengujian).
-   **File dibuat/diubah:**
    -   `lib/orders/last-order.ts` (baru): simpan/baca/hapus pesanan terakhir di `localStorage`.
    -   `components/storefront/last-order-card.tsx` (baru): kartu "Pesanan terakhir di perangkat ini" di halaman Lacak.
    -   `components/storefront/checkout-form.tsx`: menyimpan nomor pesanan setelah checkout berhasil dan menambahkan petunjuk pemulihan.
    -   `app/(storefront)/lacak/page.tsx`: menampilkan pesanan terakhir dan penjelasan bahwa pesanan tetap tersimpan di admin.
    -   `tests/unit/last-order.test.ts` (baru): 3 test untuk penyimpanan, validasi path, dan penghapusan.
-   **Ringkasan perubahan:**
    -   Pelanggan yang lupa nomor pesanan dapat membuka menu **Lacak Pesanan** di browser/perangkat yang sama dan langsung melihat tautan pesanan terakhir.
    -   Data pesanan tetap tersimpan di database dan dapat dicari admin melalui nomor pesanan, nama, atau nomor WhatsApp.
    -   Tidak ada pencarian berdasarkan nomor WhatsApp saja tanpa nomor pesanan, untuk menghindari membuka data pelanggan lain.
-   **Perintah pengujian dan hasil:**
    -   `npm run typecheck` --- lulus.
    -   `npm run build` --- lulus.
    -   `npm test` --- **19 test lulus, 0 gagal** (sebelumnya 16).
-   **Masalah tersisa:**
    -   Pemulihan otomatis hanya berlaku di browser/perangkat yang sama; jika berganti perangkat atau menghapus data browser, pelanggan perlu menghubungi admin.
    -   Verifikasi OTP WhatsApp untuk pencarian lintas perangkat belum dibuat.
-   **Tahap berikutnya:** uji alur checkout nyata di browser untuk memastikan kartu pesanan terakhir muncul, lalu lanjut audit keamanan dan QA mobile.

### 2026-12-02 --- Implementasi storefront, admin, dan verifikasi lokal

-   **Tahap:** 1--12 (fondasi, storefront, admin, laporan) serta sebagian 14.
-   **File dibuat/diubah:**
    -   DB scripts: `scripts/_env.ts`, `scripts/migrate.ts`, `scripts/seed.ts`, `scripts/reset.ts`.
    -   Storefront: `app/(storefront)/page.tsx`, `katalog/`, `keranjang/`, `checkout/`, `pesanan/`, `lacak/`, `kontak/`; komponen di `components/storefront/`.
    -   Admin: `app/admin/layout.tsx`, `app/admin/login/`, `app/admin/(panel)/` (dashboard, produk, kategori, pesanan, pelanggan, laporan, pengaturan); komponen di `components/admin/`; aksi di `app/admin/actions.ts`.
    -   Pendukung: `lib/constants.ts`, `next.config.ts`, `tests/unit/`, `tests/e2e/run.ts`.
-   **Ringkasan perubahan:**
    -   Memperbaiki error typecheck baseline pada `lib/db/index.ts` dan `lib/data/admin.ts`.
    -   Menambahkan skrip migrasi/seed/reset yang memuat `.env.local` tanpa mencetak secret, dengan pengaman untuk database remote.
    -   Membangun alur belanja lengkap: katalog, varian, keranjang, checkout, simpan pesanan, WhatsApp, halaman pesanan, dan pelacakan.
    -   Membangun panel admin dengan proteksi sesi, CRUD produk/kategori, pengelolaan status/pembayaran/pengiriman, laporan, dan pengaturan toko.
    -   Menambahkan 16 unit test dan smoke test e2e lokal.
-   **Perintah pengujian dan hasil:**
    -   `npm run typecheck` --- lulus tanpa error (setelah build membersihkan tipe lama).
    -   `npm run build` --- lulus; seluruh route storefront, admin, dan API terdaftar.
    -   `npm test` --- 16 test lulus, 0 gagal.
    -   `npm run db:reset && npm run db:migrate && npm run db:seed` --- lulus; database lokal dikembalikan ke data demo bersih.
    -   Uji browser lokal: login admin, dashboard, produk, kategori, pesanan, pelanggan, laporan, pengaturan tampil tanpa error konsol.
    -   Uji aksi admin: ubah status pesanan berhasil; tambah produk berhasil (17 produk); tambah kategori berhasil (14 kategori).
    -   Uji checkout API lokal sebelumnya berhasil membuat order `WF-261202-RDXJ`; pelacakan dan tautan WhatsApp valid.
    -   Data uji produk/kategori dan order uji kemudian dibersihkan dengan reset + seed.
-   **Artefak sementara:** route `api/dev-login` dan skrip smoke sementara sudah dihapus; tidak ada kredensial yang ditampilkan.
-   **Masalah tersisa / catatan:**
    -   Pengujian installability PWA/offline di perangkat nyata belum dilakukan.
    -   Security review menyeluruh (rate limit, CSRF/origin, upload, RLS Supabase) masih perlu dilanjutkan.
    -   Deployment belum dilakukan dan memerlukan persetujuan pemilik.
-   **Tahap berikutnya:**
    1.  Uji alur admin produk/kategori/pengaturan dan checkout langsung dari browser dengan interaksi pengguna nyata.
    2.  Audit keamanan upload, akses file, session, dan rate limit.
    3.  Uji PWA/offline dan QA mobile.
    4.  Siapkan dokumentasi operasional/deployment setelah ada persetujuan.

### 2026-12-02 --- Audit arsip awal

-   Diperiksa daftar isi ZIP dan file source (tanpa membuka nilai
    `.env.local`).
-   Teridentifikasi stack Next.js/React/TypeScript/Tailwind.
-   Ditemukan API orders/uploads/track/files.
-   Ditemukan lapisan data, auth, storage, validation,
    PGlite/PostgreSQL, dan tiga migrasi SQL.
-   Tidak ditemukan UI route root/katalog/checkout/admin dalam arsip.
-   Tidak ditemukan `scripts/migrate.ts`, `scripts/seed.ts`,
    `scripts/reset.ts`, atau folder `tests/`.
-   Belum menjalankan typecheck/build/test.
-   Berikutnya: validasi workspace aktual dan jalankan baseline
    build/typecheck.

## Log pekerjaan terbaru --- format penambahan

Untuk setiap sesi, tambahkan: - Tanggal/waktu: - Agent/model: - Tahap: -
File dibuat/diubah: - Ringkasan perubahan: - Perintah pengujian: - Hasil
pengujian: - Masalah tersisa: - Tahap berikutnya:
