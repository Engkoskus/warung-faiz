alter table store_settings
  add column if not exists promo_banner_messages text,
  add column if not exists promo_banner_link text,
  add column if not exists promo_banner_active boolean not null default false;
