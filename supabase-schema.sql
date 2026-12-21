
-- 2 Cents Clothing: Supabase starter schema
-- Run in Supabase Dashboard > SQL Editor.
-- Admin access is granted only through trusted server-side app_metadata.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) not null default 0 check (compare_at_price >= 0),
  tag text not null default '',
  stock integer not null default 0 check (stock >= 0),
  sizes text[] not null default '{}',
  image_url text not null default '',
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  customer_name text not null,
  phone text not null,
  delivery_address text not null,
  payment_method text not null default 'Cash on Delivery',
  payment_reference text not null default '',
  customer_note text not null default '',
  subtotal numeric(12,2) not null check (subtotal >= 0),
  delivery_charge numeric(12,2) not null default 0 check (delivery_charge >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  total numeric(12,2) not null check (total >= 0),
  status text not null default 'pending'
    check (status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  selected_size text not null default ''
);

create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_percent numeric(5,2) not null check (discount_percent > 0 and discount_percent <= 90),
  is_active boolean not null default true,
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit >= 0),
  used_count integer not null default 0 check (used_count >= 0),
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.store_settings enable row level security;
alter table public.promo_codes enable row level security;

-- Admin identity must be assigned by a trusted server/admin process.
-- Never let a user set their own app_metadata role from the browser.
create or replace function public.is_store_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

drop policy if exists "Active products are readable" on public.products;
create policy "Active products are readable" on public.products
for select to anon, authenticated using (is_active or public.is_store_admin());

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
for all to authenticated using (public.is_store_admin())
with check (public.is_store_admin());

drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders" on public.orders
for select to authenticated using (user_id = auth.uid() or public.is_store_admin());

drop policy if exists "Customers create own orders" on public.orders;
create policy "Customers create own orders" on public.orders
for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders
for update to authenticated using (public.is_store_admin())
with check (public.is_store_admin());

drop policy if exists "Customers read own order items" on public.order_items;
create policy "Customers read own order items" on public.order_items
for select to authenticated using (
  public.is_store_admin() or exists (
    select 1 from public.orders o
    where o.id = order_id and o.user_id = auth.uid()
  )
);

drop policy if exists "Customers create own order items" on public.order_items;
create policy "Customers create own order items" on public.order_items
for insert to authenticated with check (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);

drop policy if exists "Admins manage order items" on public.order_items;
create policy "Admins manage order items" on public.order_items
for all to authenticated using (public.is_store_admin())
with check (public.is_store_admin());

drop policy if exists "Store settings readable" on public.store_settings;
create policy "Store settings readable" on public.store_settings
for select to anon, authenticated using (true);

drop policy if exists "Admins manage store settings" on public.store_settings;
create policy "Admins manage store settings" on public.store_settings
for all to authenticated using (public.is_store_admin())
with check (public.is_store_admin());

drop policy if exists "Active promo codes readable" on public.promo_codes;
create policy "Active promo codes readable" on public.promo_codes
for select to anon, authenticated using (
  is_active and (starts_at is null or starts_at <= now())
  and (expires_at is null or expires_at > now())
  or public.is_store_admin()
);

drop policy if exists "Admins manage promo codes" on public.promo_codes;
create policy "Admins manage promo codes" on public.promo_codes
for all to authenticated using (public.is_store_admin())
with check (public.is_store_admin());

insert into public.store_settings(key, value)
values
 ('delivery', '{"inside_dhaka":0,"outside_dhaka":0}'::jsonb),
 ('payment_methods', '{"cod":true,"bkash":false,"nagad":false,"bank":false}'::jsonb)
on conflict (key) do nothing;


-- Customer profile data. Each customer can read/update only their own profile.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "Customers read own profile" on public.profiles;
create policy "Customers read own profile" on public.profiles
for select to authenticated using (id = auth.uid() or public.is_store_admin());
drop policy if exists "Customers insert own profile" on public.profiles;
create policy "Customers insert own profile" on public.profiles
for insert to authenticated with check (id = auth.uid());
drop policy if exists "Customers update own profile" on public.profiles;
create policy "Customers update own profile" on public.profiles
for update to authenticated using (id = auth.uid() or public.is_store_admin())
with check (id = auth.uid() or public.is_store_admin());

-- Important production hardening:
-- For production checkout, replace direct client inserts with a server-side
-- Edge Function that validates prices, stock, promo codes and totals, then
-- creates orders/order_items atomically. Never trust totals sent by a browser.
