alter table orders
  add column if not exists customer_segment text not null default 'general'
    check (customer_segment in ('general', 'teacher', 'student')),
  add column if not exists teacher_partner_id text,
  add column if not exists school_name text,
  add column if not exists school_level text,
  add column if not exists student_class text,
  add column if not exists print_promotion_id text;

alter table orders
  alter column customer_whatsapp drop not null;

alter table customers
  alter column whatsapp drop not null;

create table if not exists teacher_partners (
  id text primary key,
  customer_id text references customers(id) on delete set null,
  full_name text not null,
  whatsapp text not null unique,
  school_name text not null,
  school_level text not null check (school_level in ('SD', 'SMP', 'SMA', 'SMK')),
  school_address text not null,
  subject text,
  email text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'suspended')),
  verified_by text references admin_users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists teacher_partners_status_idx
  on teacher_partners(status, created_at desc);
create index if not exists teacher_partners_school_idx
  on teacher_partners(school_name);
create index if not exists orders_customer_segment_created_idx
  on orders(customer_segment, created_at desc);
create index if not exists orders_teacher_partner_created_idx
  on orders(teacher_partner_id, created_at desc);

create table if not exists teacher_otp_challenges (
  id text primary key,
  partner_id text not null references teacher_partners(id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists teacher_otp_partner_idx
  on teacher_otp_challenges(partner_id, created_at desc);

alter table order_items
  add column if not exists production_cost_known boolean not null default false;
update order_items
  set production_cost_known = true
  where cost_price > 0 and production_cost_known = false;

alter table uploaded_files drop constraint if exists uploaded_files_mime_type_check;
alter table uploaded_files add constraint uploaded_files_mime_type_check
  check (mime_type in (
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp'
  ));

update storage.buckets
set allowed_mime_types = array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/webp'
]
where id = 'order-files';

alter table orders drop constraint if exists orders_teacher_partner_id_fkey;
alter table orders add constraint orders_teacher_partner_id_fkey
  foreign key (teacher_partner_id) references teacher_partners(id) on delete set null;

create table if not exists print_service_rates (
  id text primary key,
  segment text not null check (segment in ('teacher', 'student')),
  service_code text not null,
  service_name text not null,
  paper_type text not null default 'A4',
  black_white_single integer not null check (black_white_single >= 0),
  black_white_duplex integer not null check (black_white_duplex >= 0),
  color_single integer not null check (color_single >= 0),
  color_duplex integer not null check (color_duplex >= 0),
  finishing_price integer not null default 0 check (finishing_price >= 0),
  minimum_copies integer not null default 1 check (minimum_copies >= 1),
  valid_from timestamptz,
  valid_until timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (segment, service_code, paper_type),
  check (valid_until is null or valid_from is null or valid_until > valid_from)
);
create index if not exists print_service_rates_active_idx
  on print_service_rates(segment, is_active, service_code);

create table if not exists print_promotions (
  id text primary key,
  name text not null,
  segment text not null default 'teacher' check (segment in ('teacher')),
  service_code text,
  discount_type text not null check (discount_type in ('fixed', 'percent')),
  discount_value integer not null check (discount_value > 0),
  minimum_copies integer not null default 1 check (minimum_copies >= 1),
  valid_from timestamptz,
  valid_until timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 100),
  check (valid_until is null or valid_from is null or valid_until > valid_from)
);
create index if not exists print_promotions_active_idx
  on print_promotions(segment, is_active, valid_from, valid_until);

alter table orders drop constraint if exists orders_print_promotion_id_fkey;
alter table orders add constraint orders_print_promotion_id_fkey
  foreign key (print_promotion_id) references print_promotions(id) on delete set null;

alter table teacher_partners enable row level security;
alter table teacher_otp_challenges enable row level security;
alter table print_service_rates enable row level security;
alter table print_promotions enable row level security;
