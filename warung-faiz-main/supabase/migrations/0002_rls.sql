-- WARUNG FAIZ — Row Level Security untuk Supabase
-- Aplikasi memakai service role di server untuk operasi tulis dan data privat.
-- Policy publik hanya membuka katalog aktif dan pengaturan toko yang memang
-- dibutuhkan storefront. Data pesanan/pelanggan/file TIDAK dapat dibaca anon.

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.uploaded_files enable row level security;
alter table public.order_items enable row level security;
alter table public.printing_specifications enable row level security;
alter table public.payments enable row level security;
alter table public.deliveries enable row level security;
alter table public.order_status_history enable row level security;
alter table public.store_settings enable row level security;
alter table public.admin_users enable row level security;

create or replace function public.is_warung_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where id = auth.uid()::text and is_active = true
  );
$$;

revoke all on function public.is_warung_admin() from public;
grant execute on function public.is_warung_admin() to authenticated;

-- ── Katalog publik ──────────────────────────────────────────────────────────
drop policy if exists "public reads active categories" on public.categories;
create policy "public reads active categories"
  on public.categories for select to anon, authenticated
  using (is_active = true);

drop policy if exists "public reads active products" on public.products;
create policy "public reads active products"
  on public.products for select to anon, authenticated
  using (is_active = true);

drop policy if exists "public reads active variants" on public.product_variants;
create policy "public reads active variants"
  on public.product_variants for select to anon, authenticated
  using (is_active = true);

drop policy if exists "public reads store settings" on public.store_settings;
create policy "public reads store settings"
  on public.store_settings for select to anon, authenticated
  using (id = 'default');

-- ── Admin (dashboard memakai Supabase Auth + service role di server) ─────────
drop policy if exists "admins manage categories" on public.categories;
create policy "admins manage categories"
  on public.categories for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins manage products" on public.products;
create policy "admins manage products"
  on public.products for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins manage variants" on public.product_variants;
create policy "admins manage variants"
  on public.product_variants for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins read customers" on public.customers;
create policy "admins read customers"
  on public.customers for select to authenticated
  using (public.is_warung_admin());

drop policy if exists "admins manage orders" on public.orders;
create policy "admins manage orders"
  on public.orders for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins manage order items" on public.order_items;
create policy "admins manage order items"
  on public.order_items for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins manage printing specs" on public.printing_specifications;
create policy "admins manage printing specs"
  on public.printing_specifications for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins manage payments" on public.payments;
create policy "admins manage payments"
  on public.payments for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins manage deliveries" on public.deliveries;
create policy "admins manage deliveries"
  on public.deliveries for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins read status history" on public.order_status_history;
create policy "admins read status history"
  on public.order_status_history for select to authenticated
  using (public.is_warung_admin());

drop policy if exists "admins manage files" on public.uploaded_files;
create policy "admins manage files"
  on public.uploaded_files for all to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admins read settings" on public.store_settings;
create policy "admins read settings"
  on public.store_settings for select to authenticated
  using (public.is_warung_admin());

drop policy if exists "admins update settings" on public.store_settings;
create policy "admins update settings"
  on public.store_settings for update to authenticated
  using (public.is_warung_admin()) with check (public.is_warung_admin());

drop policy if exists "admin reads own profile" on public.admin_users;
create policy "admin reads own profile"
  on public.admin_users for select to authenticated
  using (id = auth.uid()::text or public.is_warung_admin());

-- Catatan: tidak ada policy INSERT/UPDATE untuk orders dari anon.
-- Checkout wajib melalui API server yang memvalidasi harga & stok.
