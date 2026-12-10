-- WARUNG FAIZ — skema inti PostgreSQL (kompatibel Supabase)
-- Jalankan pada database kosong sebelum migration RLS.
-- Semua ID dibuat oleh aplikasi (UUID v4) agar portabel dan dapat diuji.

create table if not exists categories (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text,
  kind text not null check (kind in ('printing', 'snack', 'digital_invitation')),
  icon text not null default 'Package',
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists products (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text not null,
  kind text not null check (kind in ('printing', 'snack', 'digital_invitation')),
  category_id text not null references categories(id) on delete restrict,
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= price),
  cost_price integer not null default 0 check (cost_price >= 0),
  unit text not null default 'pcs',
  image_url text,
  stock integer not null default 0 check (stock >= 0),
  sku text unique,
  min_order integer not null default 1 check (min_order >= 1),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table categories drop constraint if exists categories_kind_check;
alter table categories add constraint categories_kind_check
  check (kind in ('printing', 'snack', 'digital_invitation'));
create index if not exists products_category_idx on products(category_id);
create index if not exists products_kind_active_idx on products(kind, is_active);
create index if not exists products_featured_idx on products(is_featured) where is_featured = true;

create table if not exists product_variants (
  id text primary key,
  product_id text not null references products(id) on delete cascade,
  name text not null,
  variant_type text not null default 'varian',
  price_delta integer not null default 0,
  stock integer not null default 0 check (stock >= 0),
  sku text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, name)
);
alter table products drop constraint if exists products_kind_check;
alter table products add constraint products_kind_check
  check (kind in ('printing', 'snack', 'digital_invitation'));
create index if not exists variants_product_idx on product_variants(product_id);

create table if not exists customers (
  id text primary key,
  name text not null,
  whatsapp text not null unique,
  address text,
  notes text,
  total_orders integer not null default 0,
  total_spent integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customers_name_idx on customers(name);

create table if not exists orders (
  id text primary key,
  order_number text not null unique,
  public_token text not null unique,
  customer_id text references customers(id) on delete set null,
  customer_name text not null,
  customer_whatsapp text not null,
  order_type text not null check (order_type in ('printing', 'snack', 'digital_invitation', 'mixed')),
  status text not null check (status in (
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
  )),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'partial', 'paid', 'refunded')),
  payment_method text not null check (payment_method in ('transfer', 'qris', 'cash')),
  shipping_method text not null check (shipping_method in ('pickup', 'delivery')),
  address text,
  notes text,
  subtotal integer not null check (subtotal >= 0),
  discount_total integer not null default 0 check (discount_total >= 0),
  shipping_cost integer not null default 0 check (shipping_cost >= 0),
  total integer not null check (total >= 0),
  admin_note text,
  design_status text not null default 'not_required' check (design_status in ('not_required', 'pending', 'approved', 'revision')),
  price_status text not null default 'pending' check (price_status in ('not_required', 'pending', 'confirmed')),
  stock_restored boolean not null default false,
  source text not null default 'web',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table orders drop constraint if exists orders_order_type_check;
alter table orders add constraint orders_order_type_check
  check (order_type in ('printing', 'snack', 'digital_invitation', 'mixed'));
create index if not exists orders_status_idx on orders(status);
create index if not exists orders_created_idx on orders(created_at desc);
create index if not exists orders_whatsapp_idx on orders(customer_whatsapp);
create index if not exists orders_customer_idx on orders(customer_id);

create table if not exists uploaded_files (
  id text primary key,
  order_id text references orders(id) on delete cascade,
  original_name text not null,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  sha256 text not null check (length(sha256) = 64),
  is_private boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists uploaded_files_order_idx on uploaded_files(order_id);
create index if not exists uploaded_files_created_idx on uploaded_files(created_at desc);

create table if not exists order_items (
  id text primary key,
  order_id text not null references orders(id) on delete cascade,
  product_id text references products(id) on delete set null,
  product_name text not null,
  product_slug text not null,
  product_kind text not null check (product_kind in ('printing', 'snack', 'digital_invitation')),
  variant_id text references product_variants(id) on delete set null,
  variant_name text,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  cost_price integer not null default 0 check (cost_price >= 0),
  line_total integer not null check (line_total >= 0),
  note text,
  customization jsonb not null default '[]'::jsonb,
  printing_spec jsonb not null default '{}'::jsonb,
  uploaded_file_id text references uploaded_files(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table order_items drop constraint if exists order_items_product_kind_check;
alter table order_items add constraint order_items_product_kind_check
  check (product_kind in ('printing', 'snack', 'digital_invitation'));
alter table order_items add column if not exists customization jsonb not null default '[]'::jsonb;
create index if not exists order_items_order_idx on order_items(order_id);
create index if not exists order_items_product_idx on order_items(product_id);

create table if not exists printing_specifications (
  id text primary key,
  order_item_id text not null unique references order_items(id) on delete cascade,
  order_id text not null references orders(id) on delete cascade,
  paper_size text,
  material text,
  color_mode text,
  sides text,
  finishing text,
  quantity integer not null default 1 check (quantity > 0),
  design_notes text,
  uploaded_file_id text references uploaded_files(id) on delete set null,
  design_status text not null default 'pending' check (design_status in ('pending', 'approved', 'revision')),
  price_status text not null default 'pending' check (price_status in ('pending', 'confirmed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists printing_specs_order_idx on printing_specifications(order_id);

create table if not exists payments (
  id text primary key,
  order_id text not null references orders(id) on delete cascade,
  amount integer not null check (amount > 0),
  method text not null check (method in ('transfer', 'qris', 'va', 'cash')),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected', 'refunded')),
  reference text,
  gateway_order_id text,
  gateway_redirect_url text,
  proof_file_id text references uploaded_files(id) on delete set null,
  paid_at timestamptz,
  verified_at timestamptz,
  verified_by text,
  notes text,
  created_at timestamptz not null default now()
);
alter table payments add column if not exists gateway_order_id text;
alter table payments add column if not exists gateway_redirect_url text;
alter table payments drop constraint if exists payments_method_check;
alter table payments add constraint payments_method_check
  check (method in ('transfer', 'qris', 'va', 'cash'));
create unique index if not exists payments_gateway_order_id_idx
  on payments(gateway_order_id) where gateway_order_id is not null;
create index if not exists payments_order_idx on payments(order_id);
create index if not exists payments_status_idx on payments(status);

create table if not exists deliveries (
  id text primary key,
  order_id text not null unique references orders(id) on delete cascade,
  method text not null check (method in ('pickup', 'delivery')),
  courier_name text,
  tracking_number text,
  shipped_at timestamptz,
  delivered_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_status_history (
  id text primary key,
  order_id text not null references orders(id) on delete cascade,
  from_status text check (from_status is null or from_status in (
    'MENUNGGU_KONFIRMASI','MENUNGGU_FILE','MENUNGGU_PERSETUJUAN_DESAIN',
    'MENUNGGU_PEMBAYARAN','DALAM_PROSES_CETAK','SELESAI','SIAP_DIAMBIL',
    'DIKIRIM','SELESAI_DITERIMA','DIPROSES','DIKEMAS','DALAM_PENGIRIMAN','DIBATALKAN'
  )),
  to_status text not null check (to_status in (
    'MENUNGGU_KONFIRMASI','MENUNGGU_FILE','MENUNGGU_PERSETUJUAN_DESAIN',
    'MENUNGGU_PEMBAYARAN','DALAM_PROSES_CETAK','SELESAI','SIAP_DIAMBIL',
    'DIKIRIM','SELESAI_DITERIMA','DIPROSES','DIKEMAS','DALAM_PENGIRIMAN','DIBATALKAN'
  )),
  note text,
  changed_by text not null default 'system',
  created_at timestamptz not null default now()
);
create index if not exists order_status_history_order_idx on order_status_history(order_id, created_at);

create table if not exists store_settings (
  id text primary key default 'default' check (id = 'default'),
  store_name text not null default 'WARUNG FAIZ',
  slogan text not null default 'Pesan Mudah, Belanja Praktis.',
  whatsapp text not null default '6285139501904',
  address text,
  maps_url text,
  operational_hours text,
  bank_name text,
  bank_account_number text,
  bank_account_name text,
  qris_image_url text,
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  min_order integer not null default 0 check (min_order >= 0),
  announcement text,
  updated_at timestamptz not null default now()
);

create table if not exists admin_users (
  id text primary key,
  email text not null unique,
  name text not null,
  role text not null default 'admin' check (role in ('owner', 'admin', 'staff')),
  password_hash text,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists admin_users_email_lower_idx on admin_users (lower(email));

insert into store_settings (id) values ('default') on conflict (id) do nothing;
