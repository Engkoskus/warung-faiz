# LAPORAN AUDIT TEKNIS --- WARUNG FAIZ

**Tanggal audit:** 2 Desember 2026\
**Basis audit:** Arsip `warung-faiz.zip` yang diunggah pengguna.\
**Ruang lingkup:** Inventaris file, konfigurasi proyek, API, lapisan
data, autentikasi, migrasi SQL, dan kesiapan untuk dilanjutkan oleh
coding agent.

> **Batas audit:** Audit ini dilakukan secara statis dari isi arsip.
> Saya belum menjalankan `npm install`, `npm run typecheck`, `npm test`,
> atau `npm run build`. Karena itu, tidak ada klaim bahwa aplikasi
> berhasil dikompilasi atau berjalan. Isi `.env.local` sengaja tidak
> dibuka atau disalin ke laporan.

## 1. Ringkasan eksekutif

Proyek **tidak kosong** dan tidak perlu dibuat ulang dari awal. Arsip
berisi fondasi Next.js/TypeScript, komponen UI bersama, state keranjang,
API pesanan/unggahan/pelacakan/akses file, modul data, validasi,
autentikasi, konfigurasi PWA, aset visual, serta tiga migrasi Supabase.

Namun, arsip **belum menunjukkan aplikasi pelanggan/admin yang
lengkap**. Di dalam `app/` tidak ditemukan `page.tsx` untuk route root,
halaman katalog, halaman checkout, halaman pelacakan berbasis UI, maupun
halaman admin. Hanya ada layout dan route API. Ini berarti backend dan
fondasi telah disiapkan, tetapi pengalaman aplikasi yang dapat digunakan
pelanggan/admin belum terbukti tersedia.

Ada pula ketidaksesuaian antara skrip npm dan file yang ada:
`package.json` mendefinisikan skrip migrasi, seed, reset, test, dan e2e,
tetapi `scripts/migrate.ts`, `scripts/seed.ts`, `scripts/reset.ts`,
serta folder `tests/` tidak ditemukan dalam arsip. Skrip
`generate-assets.mjs` dan `generate_icons.py` memang ada.

**Rekomendasi utama:** pertahankan workspace yang ada, buat ulang
catatan progres, lakukan pemeriksaan runtime/typecheck, lalu lanjutkan
secara bertahap dengan agent apa pun yang dapat mengakses folder proyek
lokal. Jangan scaffold proyek baru dan jangan mengganti stack tanpa
alasan teknis yang terdokumentasi.

## 2. Inventaris teknis yang teramati

### 2.1 Stack dari `package.json`

-   Next.js `16.4.6`
-   React dan React DOM `19.3.1`
-   TypeScript `^5.9.0`
-   Tailwind CSS `^4.3.5` dengan `@tailwindcss/postcss`
-   Supabase JS `^2.120.0`
-   PostgreSQL driver `postgres`
-   PGlite `^0.6.1` untuk database lokal tertanam
-   Zod `^4.3.5` untuk validasi
-   Lucide React untuk ikon
-   `tsx` untuk menjalankan TypeScript dari Node
-   Playwright Core sebagai dependensi pengujian browser

### 2.2 Struktur file yang ditemukan

``` text
warung-faiz/
├── app/
│   ├── (storefront)/
│   │   └── layout.tsx
│   ├── api/
│   │   ├── files/[id]/route.ts
│   │   ├── orders/route.ts
│   │   ├── track/route.ts
│   │   └── uploads/route.ts
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── brand/logo.tsx
│   ├── cart/cart-provider.tsx
│   ├── category-icon.tsx
│   ├── pwa.tsx
│   ├── storefront/footer.tsx
│   ├── storefront/header.tsx
│   └── ui/toast.tsx
├── lib/
│   ├── auth/{index,password,session}.ts
│   ├── data/{admin,catalog,orders}.ts
│   ├── db/{index,seed}.ts
│   ├── orders/helpers.ts
│   ├── server/http.ts
│   ├── constants.ts
│   ├── errors.ts
│   ├── storage.ts
│   ├── types.ts
│   ├── utils.ts
│   └── validation.ts
├── public/
│   ├── icons/
│   ├── images/
│   ├── manifest.webmanifest
│   ├── offline.html
│   └── sw.js
├── scripts/
│   ├── generate-assets.mjs
│   └── generate_icons.py
├── supabase/migrations/
│   ├── 0001_schema.sql
│   ├── 0002_rls.sql
│   └── 0003_storage.sql
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── package-lock.json
├── postcss.config.mjs
└── tsconfig.json
```

Arsip juga membawa `.npm-cache` dan `node_modules`, yang menjelaskan
ukuran arsip besar. Keduanya bukan source code yang perlu dipindahkan
antar-agent. `.env.local` juga terdapat di arsip, tetapi nilainya tidak
dicantumkan dalam laporan.

## 3. Temuan per subsistem

Status menggunakan kategori: - **Ada (statis):** file/implementasi
ditemukan, tetapi belum dibuktikan berjalan. - **Belum ditemukan:**
tidak ada halaman/file yang sesuai di arsip. - **Perlu verifikasi:** ada
implementasi, tetapi perlu pengujian atau pemeriksaan
konfigurasi/runtime.

### 3.1 Aplikasi dan UI

**Ada (statis):** - Root layout `app/layout.tsx`, bahasa dokumen
Indonesia. - Global stylesheet `app/globals.css`. - Layout storefront
`app/(storefront)/layout.tsx`. - Komponen logo, header, footer, mobile
navigation (di header), toast, ikon kategori, dan cart provider. - Font
Plus Jakarta Sans dan Fraunces. - Metadata aplikasi dan warna tema
oranye.

**Belum ditemukan:** - `app/page.tsx` atau halaman route root lainnya. -
Halaman katalog dan detail produk. - Halaman keranjang/checkout. -
Halaman konfirmasi atau detail pesanan pelanggan. - Halaman form
pelacakan pesanan. - Route UI
admin/login/dashboard/produk/pesanan/laporan/pengaturan.

Catatan: route API yang tersedia tidak otomatis menyediakan UI. Route
grup `(storefront)` hanya berisi layout dalam arsip.

### 3.2 Keranjang dan alur pemesanan

**Ada (statis):** - `components/cart/cart-provider.tsx` menyediakan
state/aksi keranjang. - `app/api/orders/route.ts` menerima POST,
memeriksa origin, membatasi laju permintaan, memvalidasi payload dengan
`checkoutSchema`, membuat pesanan, membuat tautan WhatsApp, dan
mengembalikan nomor pesanan/status/total/path/tautan WhatsApp. -
`lib/orders/helpers.ts` menyediakan pembentukan pesan dan tautan
WhatsApp. - `lib/data/orders.ts` berisi implementasi data pesanan yang
cukup besar. - `lib/validation.ts` memiliki skema validasi.

**Perlu verifikasi:** - Alur checkout end-to-end dari UI belum ada dalam
arsip. - Pastikan pesanan tersimpan sebelum WhatsApp dibuka, dan status
awal tetap `MENUNGGU_KONFIRMASI`. - Uji harga dihitung di server dari
data produk, bukan mempercayai harga dari browser. - Uji pengurangan
stok atomik/transaksional untuk mencegah stok minus saat pesanan
bersamaan. - Pastikan kegagalan membuka WhatsApp tidak menghilangkan
pesanan yang telah dibuat.

### 3.3 Percetakan dan unggahan file

**Ada (statis):** - API `POST /api/uploads`. - API
`GET /api/files/[id]`. - `lib/storage.ts`. - Tabel `uploaded_files` dan
`printing_specifications` pada migrasi skema. - Aset ilustrasi kategori
percetakan.

**Perlu verifikasi:** - Batas ukuran, MIME type, ekstensi, dan validasi
isi file (bukan hanya nama/Content-Type). - Otorisasi akses file privat
dan masa berlaku token/tautan. - Penghapusan file yatim dan kebijakan
retensi. - Uji PDF/JPG/PNG/DOCX sesuai kebutuhan bisnis. - Alur
spesifikasi ukuran, bahan, warna, jumlah, instruksi, persetujuan desain,
dan konfirmasi harga melalui UI belum ditemukan.

### 3.4 Katalog dan camilan

**Ada (statis):** - `lib/data/catalog.ts`, `lib/data/seed.ts`, tipe
produk/kategori/varian, validasi, dan aset gambar produk. -
`lib/data/admin.ts` memiliki fungsi manajemen produk/kategori/pengaturan
dan fungsi administratif lain.

**Belum ditemukan:** - Halaman katalog publik dan filter kategori. -
Halaman detail produk/varian. - UI admin untuk membuat/mengedit produk,
stok, harga, foto, dan status aktif.

**Perlu verifikasi:** - Stok produk/varian tidak boleh negatif. - Harga
dan total pesanan dihitung ulang di server. - Produk nonaktif tidak
dapat dipesan. - Data demo harus jelas ditandai dan tidak terbawa ke
produksi tanpa persetujuan.

### 3.5 Database

**Ada (statis):** - Lapisan database `lib/db/index.ts` mendukung PGlite
lokal dan PostgreSQL melalui `DATABASE_URL`. - Mode lokal membaca
`0001_schema.sql`, kemudian memanggil `seedIfEmpty`. - Mode Supabase
menjalankan migrasi otomatis hanya bila `AUTO_MIGRATE=true`; pengisian
demo hanya bila `SEED_DEMO=true`. - Migrasi membuat tabel kategori,
produk, varian, pelanggan, pesanan, file unggahan, item pesanan,
spesifikasi cetak, pembayaran, pengiriman, riwayat status, pengaturan
toko, dan admin.

**Perlu verifikasi:** - Jalankan migrasi pada database kosong dan
database yang sudah berisi data uji. - Periksa konsistensi skema SQL
dengan query dalam `lib/data/*`. - Jangan aktifkan `AUTO_MIGRATE` di
produksi tanpa backup, review migrasi, dan persetujuan. - Periksa
koneksi/pooler Supabase dan SSL sesuai environment hosting.

### 3.6 Autentikasi dan keamanan

**Ada (statis):** - Modul `lib/auth/index.ts`, `password.ts`,
`session.ts`. - Migrasi RLS `0002_rls.sql` dan storage policy
`0003_storage.sql`. - API menggunakan helper origin check, rate
limiting, parsing JSON, dan error response. - `.gitignore` mengecualikan
`.env`, `.env.local`, `.data`, cache, dan artefak.

**Perlu verifikasi penting:** - Pastikan session admin memakai cookie
`HttpOnly`, `Secure` pada production, `SameSite` yang sesuai, expiry,
dan rotasi/invalidasi. - Periksa seluruh endpoint admin memakai
otorisasi server-side; menyembunyikan tombol di UI bukan kontrol
akses. - Verifikasi policy RLS benar-benar sesuai model akses yang
dipakai aplikasi. Karena aplikasi memakai koneksi PostgreSQL langsung
melalui `DATABASE_URL`, jangan berasumsi RLS Supabase otomatis
melindungi query server dengan role database yang memiliki bypass RLS. -
Jangan pernah mengekspos `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`,
`AUTH_SECRET`, atau password admin ke browser/log. - Rate limit saat ini
tampak berbasis proses; untuk multi-instance/serverless, gunakan
penyimpanan rate limit bersama atau proteksi edge. - Review CORS/origin
check, CSRF, brute-force login, dan pesan error. - Tinjau kebijakan
upload: file pelanggan bersifat privat dan hanya bisa diakses oleh pihak
berwenang.

### 3.7 PWA

**Ada (statis):** - `public/manifest.webmanifest`, `public/sw.js`,
`public/offline.html`, ikon aplikasi, serta komponen registrasi service
worker/install prompt. - Metadata root mengacu pada manifest.

**Perlu verifikasi:** - Uji installability di Android/Chrome melalui
HTTPS. - Uji cache agar data keranjang/pesanan privat tidak tersimpan
dalam cache publik. - Uji pembaruan service worker dan strategi cache
API. - Pastikan halaman offline tidak menyiratkan pesanan berhasil jika
API tidak dapat dijangkau.

### 3.8 Skrip dan pengujian

`package.json` mendefinisikan: - `dev`, `build`, `start`, `typecheck` -
`db:migrate`, `db:seed`, `db:reset` - `test`, `test:e2e`, `verify`

Tetapi file berikut tidak ditemukan: - `scripts/migrate.ts` -
`scripts/seed.ts` - `scripts/reset.ts` - folder `tests/`

Ini adalah ketidaksesuaian nyata yang harus diperbaiki: hapus/perbaiki
script yang tidak ada atau implementasikan file dan test yang
dijanjikan. Jangan menjalankan `npm run verify` sebelum dependensi dan
skrip diperiksa.

## 4. Environment dan konfigurasi

Variabel yang didokumentasikan di `.env.example`: -
`NEXT_PUBLIC_STORE_WHATSAPP` - `NEXT_PUBLIC_SITE_URL` - `AUTH_SECRET` -
`DEMO_ADMIN_EMAIL` - `DEMO_ADMIN_PASSWORD` - `SEED_DEMO` -
`NEXT_PUBLIC_SUPABASE_URL` - `NEXT_PUBLIC_SUPABASE_ANON_KEY` -
`SUPABASE_SERVICE_ROLE_KEY` - `DATABASE_URL` - `STORAGE_BUCKET`

Komentar `.env.example` menyatakan mode lokal memakai PGlite di
`.data/pglite`, sedangkan mode Supabase memakai `DATABASE_URL` dan dapat
memakai Supabase Auth/Storage sesuai konfigurasi.

**Penting:** `.env.local` ada di arsip, tetapi nilainya tidak diperiksa
dan tidak boleh disalin ke chat, laporan, repository, atau agent yang
tidak dipercaya. Pastikan file tersebut tetap di luar Git. Bila arsip
pernah dikirim ke pihak yang tidak semestinya dan berisi secret aktif,
rotasi secret terkait.

## 5. Risiko dan prioritas

  -----------------------------------------------------------------------
  Prioritas               Temuan                  Tindakan
  ----------------------- ----------------------- -----------------------
  P0                      Tidak ada halaman root  Buat route pelanggan
                          dan halaman UI utama    dasar setelah audit
                          yang ditemukan          runtime

  P0                      `.env.local` ada di     Jaga rahasia;
                          arsip                   verifikasi apakah
                                                  pernah terpapar dan
                                                  rotasi bila perlu

  P1                      Skrip                   Sinkronkan
                          migrasi/seed/reset dan  `package.json` dengan
                          folder test yang        file nyata
                          dirujuk tidak ada       

  P1                      Belum ada bukti         Jalankan pemeriksaan
                          typecheck/build/test    lokal dan perbaiki
                          berhasil                error aktual

  P1                      Endpoint upload/file    Audit otorisasi,
                          menyentuh data privat   validasi file, batas
                                                  ukuran, dan storage

  P1                      Endpoint admin belum    Audit semua route
                          bisa dinilai lengkap    server-side sebelum
                          tanpa UI dan test       rilis

  P2                      PWA ada tetapi belum    Uji install, offline,
                          diuji di perangkat      update cache

  P2                      Tidak ada progress log  Tambahkan
                                                  `PROJECT_PROGRESS.md`
                                                  dan perbarui tiap tahap
  -----------------------------------------------------------------------

## 6. Rencana kelanjutan yang direkomendasikan

### Tahap A --- Amankan dan buat baseline

1.  Duplikasikan folder `warung-faiz` sebagai backup sebelum perubahan.
2.  Pastikan `.env.local` tidak masuk Git/arsip publik.
3.  Hapus `.npm-cache` dan `node_modules` hanya dari salinan
    arsip/backup distribusi, bukan dari workspace aktif tanpa alasan.
4.  Jalankan `npm ci`.
5.  Jalankan `npm run typecheck`, lalu `npm run build`; catat log penuh.
6.  Perbaiki error yang benar-benar muncul, jangan menebak.

### Tahap B --- Lengkapi halaman pelanggan

1.  Buat halaman utama route `/`.
2.  Buat katalog percetakan dan camilan, detail produk/varian,
    pencarian/filter.
3.  Integrasikan cart provider.
4.  Buat checkout pelanggan tanpa login dengan data nama, WhatsApp,
    alamat bila antar, pilihan pickup/kurir, catatan, dan file cetak.
5.  Hubungkan POST `/api/orders` dan tampilkan hasil pesanan serta
    tombol WhatsApp.
6.  Buat halaman status/detail pesanan dengan verifikasi token yang
    aman.

### Tahap C --- Lengkapi admin

1.  Buat login admin dan proteksi route.
2.  Dashboard ringkas.
3.  CRUD kategori/produk/varian dan pengelolaan stok.
4.  Manajemen pesanan dan status terpisah untuk percetakan/camilan.
5.  Kelola file, persetujuan desain, harga, pembayaran, dan pengiriman.
6.  Pengaturan toko dan laporan yang memisahkan omzet, biaya, dan laba.

### Tahap D --- QA dan rilis

1.  Tambahkan test unit untuk validasi, helper, kalkulasi harga/stok,
    dan otorisasi.
2.  Tambahkan test integrasi untuk checkout, tracking, upload, dan
    endpoint admin.
3.  Tambahkan e2e untuk alur pelanggan dan admin.
4.  Uji PWA di Android dan browser desktop.
5.  Uji backup/restore database dan akses file.
6.  Deployment/domain/layanan berbayar hanya setelah persetujuan
    pemilik.

## 7. Kriteria selesai minimum (MVP)

-   Pengunjung dapat membuka tautan tanpa login dan tanpa instal
    aplikasi.
-   Pengunjung dapat melihat katalog percetakan dan camilan.
-   Keranjang menghitung subtotal secara konsisten.
-   Checkout menyimpan pesanan ke database sebelum membuka WhatsApp.
-   Status awal pesanan adalah menunggu konfirmasi, bukan otomatis
    lunas/terkonfirmasi.
-   File percetakan tersimpan privat dan dapat diakses oleh admin
    berwenang.
-   Admin dapat masuk, mengelola produk/stok, melihat pesanan, dan
    memperbarui status.
-   Stok tidak dapat menjadi negatif.
-   PWA dapat dipasang, tetapi penggunaan melalui browser tetap
    didukung.
-   Test dasar, typecheck, dan production build berhasil.
-   Secret tidak terekspos ke browser atau repository.

## 8. Keputusan produk yang harus dipertahankan

-   Nama: **WARUNG FAIZ**
-   Slogan: **"Pesan Mudah, Belanja Praktis."**
-   Model: website mobile-first/PWA; pelanggan tidak wajib login atau
    memasang aplikasi.
-   Warna: oranye utama, putih, navy gelap sebagai warna sekunder.
-   WhatsApp toko: nomor yang dikonfigurasi adalah `6282129960218`.
-   Pesanan disimpan ke database lalu WhatsApp dibuka dengan ringkasan
    pesan.
-   Membuka WhatsApp bukan bukti pesanan telah dikonfirmasi atau
    dibayar.
-   Opsi pemenuhan: ambil sendiri atau kurir.
-   Metode pembayaran yang direncanakan: transfer bank, QRIS, tunai saat
    pengambilan; jangan membuat nomor rekening/QRIS fiktif.
-   Jangan menganggap omzet sebagai laba. Laporan harus membedakan
    pendapatan, biaya, dan laba.
-   Harga cetak dapat memerlukan konfirmasi admin.
-   Stok camilan harus terlindungi dari nilai negatif.

## 9. Batasan audit dan langkah verifikasi

Audit ini membuktikan keberadaan file dan membaca implementasi statis
tertentu. Audit ini **tidak** membuktikan: - aplikasi berhasil
start/build, - Supabase benar-benar terhubung, - kredensial valid, -
migrasi berhasil dijalankan, - semua query cocok dengan skema runtime, -
upload aman dalam kondisi produksi, - RLS/otorisasi bebas celah, - fitur
bisnis sudah lulus uji pengguna.

Langkah pertama agent berikutnya harus mengulangi inventarisasi pada
workspace aktual, membaca file sumber sebelum mengubahnya, lalu
menjalankan pemeriksaan yang tersedia. Jika file workspace berbeda dari
ZIP ini, kondisi workspace aktual yang menjadi acuan.
