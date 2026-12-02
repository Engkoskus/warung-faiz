-- WARUNG FAIZ — bucket privat untuk file desain pelanggan.
-- Jalankan setelah schema & RLS pada project Supabase.
-- Bucket TIDAK public. Server mengakses memakai service role dan membuat
-- signed URL jangka pendek setelah otorisasi admin/token pesanan diperiksa.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'order-files',
  'order-files',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins read order files" on storage.objects;
create policy "admins read order files"
  on storage.objects for select to authenticated
  using (bucket_id = 'order-files' and public.is_warung_admin());

drop policy if exists "admins upload order files" on storage.objects;
create policy "admins upload order files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'order-files' and public.is_warung_admin());

drop policy if exists "admins delete order files" on storage.objects;
create policy "admins delete order files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'order-files' and public.is_warung_admin());
