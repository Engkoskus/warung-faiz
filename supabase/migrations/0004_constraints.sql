-- WARUNG FAIZ — constraint tambahan untuk database yang sudah ada.
-- Aman dijalankan berulang: constraint lama dengan nama sama akan diganti.
-- File ini dipakai oleh scripts/migrate.ts setelah 0001_schema.sql.

alter table if exists orders drop constraint if exists orders_status_check;
alter table if exists orders add constraint orders_status_check check (status in (
  'MENUNGGU_KONFIRMASI',
  'MENUNGGU_FILE',
  'MENUNGGU_PERSETUJUAN_DESAIN',
  'MENUNGGU_PEMBAYARAN',
  'DALAM_PROSES_CETAK',
  'SELESAI',
  'SIAP_DIAMBIL',
  'DIKIRIM',
  'SELESAI_DITERIMA',
  'DIPROSES',
  'DIKEMAS',
  'DALAM_PENGIRIMAN',
  'DIBATALKAN'
));

alter table if exists order_status_history drop constraint if exists order_status_history_from_status_check;
alter table if exists order_status_history add constraint order_status_history_from_status_check
  check (from_status is null or from_status in (
    'MENUNGGU_KONFIRMASI','MENUNGGU_FILE','MENUNGGU_PERSETUJUAN_DESAIN',
    'MENUNGGU_PEMBAYARAN','DALAM_PROSES_CETAK','SELESAI','SIAP_DIAMBIL',
    'DIKIRIM','SELESAI_DITERIMA','DIPROSES','DIKEMAS','DALAM_PENGIRIMAN','DIBATALKAN'
  ));

alter table if exists order_status_history drop constraint if exists order_status_history_to_status_check;
alter table if exists order_status_history add constraint order_status_history_to_status_check
  check (to_status in (
    'MENUNGGU_KONFIRMASI','MENUNGGU_FILE','MENUNGGU_PERSETUJUAN_DESAIN',
    'MENUNGGU_PEMBAYARAN','DALAM_PROSES_CETAK','SELESAI','SIAP_DIAMBIL',
    'DIKIRIM','SELESAI_DITERIMA','DIPROSES','DIKEMAS','DALAM_PENGIRIMAN','DIBATALKAN'
  ));

alter table if exists uploaded_files drop constraint if exists uploaded_files_mime_type_check;
alter table if exists uploaded_files add constraint uploaded_files_mime_type_check
  check (mime_type in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp'));

alter table if exists uploaded_files drop constraint if exists uploaded_files_size_bytes_check;
alter table if exists uploaded_files add constraint uploaded_files_size_bytes_check
  check (size_bytes > 0 and size_bytes <= 10485760);

alter table if exists uploaded_files drop constraint if exists uploaded_files_sha256_check;
alter table if exists uploaded_files add constraint uploaded_files_sha256_check
  check (length(sha256) = 64);

alter table if exists printing_specifications drop constraint if exists printing_specifications_quantity_check;
alter table if exists printing_specifications add constraint printing_specifications_quantity_check
  check (quantity > 0);

create unique index if not exists admin_users_email_lower_idx on admin_users (lower(email));
create index if not exists uploaded_files_created_idx on uploaded_files(created_at desc);
