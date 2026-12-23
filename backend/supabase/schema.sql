-- ============================================================
-- Túi Mù 3D - Blind Box Thú Bông Mini & Thẻ Bài (Admin Edition)
-- Dán toàn bộ nội dung file này vào Supabase -> SQL Editor -> Run
-- ============================================================

-- 1. Bảng hồ sơ người chơi (gắn với auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Người chơi',
  role integer not null default 2 check (role in (0, 2)),
  coins integer not null default 500 check (coins >= 0),
  last_checkin_date date,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists role integer not null default 2;

-- 2. Bảng tủ đồ sưu tầm charm / thẻ bài
create table if not exists public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  charm_id text not null,
  quantity integer not null default 1 check (quantity > 0),
  first_obtained_at timestamptz not null default now(),
  unique (user_id, charm_id)
);

-- 3. Bảng lịch sử xé túi
create table if not exists public.open_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  charm_id text not null,
  rarity text not null check (rarity in ('common', 'rare', 'epic', 'secret')),
  is_duplicate boolean not null default false,
  refund_coins integer not null default 0 check (refund_coins >= 0),
  opened_at timestamptz not null default now()
);

-- 4. Bảng danh mục vật phẩm động (Admin quản lý)
create table if not exists public.catalog_items (
  id text primary key,
  name text not null,
  kind text not null default 'card' check (kind in ('plush', 'card')),
  species text not null default 'card',
  rarity text not null default 'common' check (rarity in ('common', 'rare', 'epic', 'secret')),
  series text not null default 'Series 01',
  primary_color text not null default '#B98559',
  secondary_color text not null default '#F5E1C8',
  accent_color text not null default '#D97B66',
  cheek_color text not null default '#EE9E9A',
  description text not null default '',
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Bảng cấu hình game (giá túi, thưởng điểm danh, tỷ lệ)
create table if not exists public.game_settings (
  id integer primary key default 1 check (id = 1),
  bag_cost integer not null default 100 check (bag_cost >= 0),
  daily_reward integer not null default 300 check (daily_reward >= 0),
  rarity_common integer not null default 60,
  rarity_rare integer not null default 27,
  rarity_epic integer not null default 10,
  rarity_secret integer not null default 3,
  updated_at timestamptz not null default now()
);

insert into public.game_settings (id) values (1) on conflict (id) do nothing;

-- 6. Bảng lịch sử nạp / chỉnh xu (Admin audit log: ai nạp cho ai)
create table if not exists public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null,
  actor_email text not null default '',
  target_user_id uuid not null references auth.users(id) on delete cascade,
  target_name text not null,
  target_email text not null default '',
  mode text not null check (mode in ('add', 'set')),
  amount integer not null,
  balance_before integer not null,
  balance_after integer not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_user_inventory_user_id on public.user_inventory(user_id);
create index if not exists idx_open_history_user_id_opened_at on public.open_history(user_id, opened_at desc);
create index if not exists idx_coin_transactions_created_at on public.coin_transactions(created_at desc);
create index if not exists idx_coin_transactions_target_user on public.coin_transactions(target_user_id);

alter table public.profiles enable row level security;
alter table public.user_inventory enable row level security;
alter table public.open_history enable row level security;
alter table public.catalog_items enable row level security;
alter table public.game_settings enable row level security;
alter table public.coin_transactions enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "inventory_select_own" on public.user_inventory;
create policy "inventory_select_own" on public.user_inventory for select using (auth.uid() = user_id);
drop policy if exists "inventory_insert_own" on public.user_inventory;
create policy "inventory_insert_own" on public.user_inventory for insert with check (auth.uid() = user_id);
drop policy if exists "inventory_update_own" on public.user_inventory;
create policy "inventory_update_own" on public.user_inventory for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "history_select_own" on public.open_history;
create policy "history_select_own" on public.open_history for select using (auth.uid() = user_id);
drop policy if exists "history_insert_own" on public.open_history;
create policy "history_insert_own" on public.open_history for insert with check (auth.uid() = user_id);

drop policy if exists "catalog_public_read" on public.catalog_items;
create policy "catalog_public_read" on public.catalog_items for select using (true);
drop policy if exists "settings_public_read" on public.game_settings;
create policy "settings_public_read" on public.game_settings for select using (true);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role, coins)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1), 'Người chơi'),
    2,
    500
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
