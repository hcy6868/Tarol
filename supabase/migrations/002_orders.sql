-- V免签订单表：存待支付 / 已支付订单
create table if not exists orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  tier text not null,
  type smallint not null,
  base_price numeric(10, 2) not null,
  real_price numeric(10, 2) not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- 同一时刻 pending 中的 (real_price, type) 必须唯一，让到账上报能精确匹配
create unique index if not exists orders_pending_price_type
  on orders(real_price, type)
  where status = 'pending';

-- 推单匹配查询用
create index if not exists orders_match
  on orders(real_price, type, status);

-- 用户查自己订单用
create index if not exists orders_user_created
  on orders(user_id, created_at desc);
