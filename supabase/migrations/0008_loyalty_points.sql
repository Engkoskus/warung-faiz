alter table customers
  add column if not exists loyalty_points integer not null default 0;

alter table orders
  add column if not exists points_redeemed integer not null default 0,
  add column if not exists points_to_earn integer not null default 0,
  add column if not exists points_earned integer not null default 0;

alter table orders
  drop constraint if exists orders_points_redeemed_check,
  drop constraint if exists orders_points_to_earn_check,
  drop constraint if exists orders_points_earned_check;

alter table orders
  add constraint orders_points_redeemed_check check (points_redeemed >= 0),
  add constraint orders_points_to_earn_check check (points_to_earn >= 0),
  add constraint orders_points_earned_check check (points_earned >= 0);

create table if not exists loyalty_transactions (
  id text primary key,
  customer_id text not null references customers(id) on delete cascade,
  order_id text not null references orders(id) on delete cascade,
  transaction_type text not null check (transaction_type in (
    'redeemed',
    'redemption_refund',
    'earned',
    'earned_reversal'
  )),
  points_delta integer not null check (points_delta <> 0),
  created_at timestamptz not null default now(),
  unique (order_id, transaction_type)
);

create index if not exists loyalty_transactions_customer_idx
  on loyalty_transactions(customer_id, created_at desc);
