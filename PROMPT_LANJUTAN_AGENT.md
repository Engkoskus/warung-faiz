# PROMPT LANJUTAN AGENT --- WARUNG FAIZ

Anda melanjutkan proyek yang sudah ada. Jangan membuat ulang proyek.

## Sumber acuan wajib

1.  Baca `PROJECT_PROGRESS.md` sampai selesai.
2.  Baca `LAPORAN_AUDIT_WARUNG_FAIZ.md` bila tersedia.
3.  Audit workspace aktual. File yang benar-benar ada di workspace lebih
    utama daripada laporan lama.
4.  Baca file sumber yang akan disentuh sebelum mengeditnya.

## Aturan keselamatan

-   Pertahankan folder dan implementasi yang sudah ada.
-   Jangan menghapus/menimpa file tanpa alasan yang jelas.
-   Jangan pernah mencetak, menyalin, mengunggah, atau memasukkan nilai
    `.env.local` ke log/chat. Jangan tampilkan secret.
-   Jangan melakukan deployment, pembelian domain, atau aktivasi layanan
    berbayar tanpa persetujuan.
-   Jangan mengarang hasil test. Jalankan test dan laporkan output
    aktual.
-   Bila tool/kuota habis, simpan perubahan yang aman, perbarui
    `PROJECT_PROGRESS.md`, dan berhenti.

## Target sesi pertama

1.  Periksa `git status` dan buat branch/backup bila tersedia.
2.  Cocokkan struktur workspace dengan PROJECT_PROGRESS.
3.  Jalankan `npm ci` bila dependency belum tersedia.
4.  Jalankan `npm run typecheck` dan `npm run build`; catat error penuh
    yang relevan.
5.  Periksa ketidaksesuaian package scripts: `db:migrate`, `db:seed`,
    `db:reset`, `test`, `test:e2e` saat ini merujuk ke file/folder yang
    tidak ada di baseline audit. Jangan jalankan script yang diketahui
    belum ada sebelum diperbaiki.
6.  Perbaiki hanya error baseline yang terukur, satu kelompok pada satu
    waktu.
7.  Perbarui PROJECT_PROGRESS.md dengan hasil, file yang diubah, dan
    langkah berikutnya.

## Target pengembangan setelah baseline stabil

Ikuti urutan dalam PROJECT_PROGRESS.md: storefront homepage, catalog,
cart/checkout, WhatsApp handoff, tracking, printing upload, admin/auth,
order management, reporting, PWA QA, tests, deployment.

## Persyaratan produk

-   WARUNG FAIZ --- "Pesan Mudah, Belanja Praktis."
-   Mobile-first PWA website; pelanggan tidak wajib login/install.
-   Oranye/putih/navy; bahasa UI Indonesia.
-   Nomor WhatsApp toko `6282129960218`, kecuali konfigurasi workspace
    aktual menyatakan berbeda.
-   Simpan pesanan ke database sebelum membuka WhatsApp.
-   Status awal tetap menunggu konfirmasi. WhatsApp dibuka bukan berarti
    pesanan confirmed atau paid.
-   Mendukung pickup dan kurir.
-   Metode pembayaran yang direncanakan: transfer, QRIS, cash pickup.
    Jangan buat rekening/QRIS fiktif.
-   Percetakan: unggah PDF/JPG/PNG/DOCX,
    ukuran/bahan/warna/jumlah/catatan, harga bisa menunggu konfirmasi
    admin.
-   Camilan: foto, varian, harga, stok, diskon; stok tidak boleh
    negatif.
-   Admin: dashboard, produk/kategori/stok, pesanan, file cetak,
    pembayaran, delivery, laporan, pengaturan.
-   Laporan membedakan pendapatan, biaya, laba.

Mulai dari audit workspace dan baseline typecheck/build. Jangan membuat
seluruh fitur sekaligus sebelum proyek berhasil diverifikasi.
