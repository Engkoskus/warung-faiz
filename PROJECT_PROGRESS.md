# PROJECT_PROGRESS --- WARUNG FAIZ

**Terakhir diperbarui:** 2 Desember 2026\
**Status umum:** Fondasi teknis tersedia; UI pelanggan dan admin belum
ditemukan lengkap dalam arsip audit.\
**Sumber baseline:** `warung-faiz.zip` yang diaudit pada 2 Desember
2026.\
**Catatan:** Ini adalah baseline hasil inspeksi statis, bukan klaim
bahwa aplikasi telah berhasil dijalankan.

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

  -----------------------------------------------------------------------
  Tahap                   Pekerjaan               Status
  ----------------------- ----------------------- -----------------------
  0                       Audit workspace,        Sebagian: ZIP diaudit;
                          backup, catat baseline, backup workspace perlu
                          lindungi secret         dikonfirmasi

  1                       Install dependency,     Belum dijalankan
                          typecheck, build, catat 
                          error aktual            

  2                       Bereskan package        Belum dikerjakan
                          scripts yang merujuk    
                          file tidak ada; siapkan 
                          test runner             

  3                       Halaman beranda `/` dan Belum ditemukan; belum
                          navigasi storefront     dikerjakan

  4                       Katalog                 Data layer ada; UI
                          percetakan/camilan,     belum ditemukan
                          kategori, detail,       
                          varian                  

  5                       Cart dan checkout       Cart provider ada; UI
                          mobile-first            belum ditemukan

  6                       Checkout API,           API ada secara statis;
                          penyimpanan pesanan,    end-to-end belum diuji
                          WhatsApp handoff        

  7                       Tracking/detail pesanan API tracking ada; UI
                          pelanggan               belum ditemukan

  8                       Upload file cetak dan   API/storage ada; audit
                          akses file aman         keamanan dan UI belum
                                                  selesai

  9                       Admin auth, dashboard,  Modul auth/data ada; UI
                          route protection        admin belum ditemukan

  10                      CRUD produk, kategori,  Data layer admin ada;
                          varian, stok            UI dan test belum
                                                  ditemukan

  11                      Pengelolaan order,      Data layer sebagian
                          status, file, harga,    ada; UI/test belum
                          pembayaran, delivery    ditemukan

  12                      Laporan pendapatan,     Belum
                          biaya, laba             diverifikasi/halaman
                                                  belum ditemukan

  13                      PWA, offline, install,  Aset/komponen ada;
                          cache update            pengujian belum
                                                  dilakukan

  14                      Test                    Folder tests tidak
                          unit/integrasi/e2e,     ditemukan
                          security review, QA     

  15                      Deployment dan          Belum dimulai; perlu
                          dokumentasi operasional persetujuan untuk
                                                  layanan berbayar
  -----------------------------------------------------------------------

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
