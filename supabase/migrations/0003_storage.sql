-- WARUNG FAIZ — Supabase Storage Setup
-- Jalankan file ini SEKALI di Supabase SQL Editor atau via CLI.
--
-- Bucket:
--   product-images  → gambar produk (public, diakses langsung via URL publik)
--   order-files     → file desain/pesanan pelanggan (private, via signed URL)

-- Buat bucket product-images (public)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,  -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Buat bucket order-files (private)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'order-files',
  'order-files',
  false,
  10485760,  -- 10 MB
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ===== RLS POLICIES =====

-- product-images: siapa saja boleh baca (public)
drop policy if exists "product-images public read" on storage.objects;
create policy "product-images public read"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- product-images: hanya service role yang boleh upload/hapus (via SUPABASE_SERVICE_ROLE_KEY)
drop policy if exists "product-images service insert" on storage.objects;
create policy "product-images service insert"
  on storage.objects for insert
  with check (bucket_id = 'product-images' AND auth.role() = 'service_role');

drop policy if exists "product-images service delete" on storage.objects;
create policy "product-images service delete"
  on storage.objects for delete
  using (bucket_id = 'product-images' AND auth.role() = 'service_role');

-- order-files: hanya service role (server) yang boleh akses
drop policy if exists "order-files service all" on storage.objects;
create policy "order-files service all"
  on storage.objects for all
  using (bucket_id = 'order-files' AND auth.role() = 'service_role')
  with check (bucket_id = 'order-files' AND auth.role() = 'service_role');
