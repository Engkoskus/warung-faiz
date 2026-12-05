alter table product_variants
  add column if not exists printing_prices jsonb not null default '{}'::jsonb;
