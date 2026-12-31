-- Ledger: Savings Accounts & Automatic Deposits
-- Run this migration in Supabase Dashboard -> SQL Editor (or via supabase db push).

grant usage on schema public to authenticated;

-- ---------------------------------------------------------------------------
-- 1. Savings Accounts / Funds
-- ---------------------------------------------------------------------------
create table if not exists public.savings_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  institution text,
  current_balance numeric(12, 2) not null default 0 check (current_balance >= 0),
  target_amount numeric(12, 2) check (target_amount is null or target_amount > 0),
  interest_rate numeric(5, 2) not null default 0 check (interest_rate >= 0 and interest_rate <= 100),
  auto_save_enabled boolean not null default false,
  auto_save_amount numeric(12, 2) not null default 0 check (auto_save_amount >= 0),
  auto_save_frequency text check (
    auto_save_frequency is null
    or auto_save_frequency in ('weekly', 'biweekly', 'semimonthly', 'monthly', 'yearly')
  ),
  next_auto_save_date date,
  anchor_day int check (anchor_day is null or (anchor_day >= 1 and anchor_day <= 31)),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists savings_accounts_user_created_idx
  on public.savings_accounts (user_id, created_at desc);

alter table public.savings_accounts enable row level security;

drop policy if exists "Users can view their own savings accounts" on public.savings_accounts;
create policy "Users can view their own savings accounts"
  on public.savings_accounts
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own savings accounts" on public.savings_accounts;
create policy "Users can insert their own savings accounts"
  on public.savings_accounts
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own savings accounts" on public.savings_accounts;
create policy "Users can update their own savings accounts"
  on public.savings_accounts
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own savings accounts" on public.savings_accounts;
create policy "Users can delete their own savings accounts"
  on public.savings_accounts
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on table public.savings_accounts to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Savings Deposit / Withdrawal History
-- ---------------------------------------------------------------------------
create table if not exists public.savings_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  savings_account_id uuid not null references public.savings_accounts(id) on delete cascade,
  kind text not null check (kind in ('deposit', 'withdrawal')),
  amount numeric(12, 2) not null check (amount > 0),
  occurred_on date not null,
  notes text,
  is_auto boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists savings_entries_user_occurred_idx
  on public.savings_entries (user_id, occurred_on desc, created_at desc);

create unique index if not exists savings_entries_auto_unique_idx
  on public.savings_entries (savings_account_id, occurred_on)
  where is_auto = true;

alter table public.savings_entries enable row level security;

drop policy if exists "Users can view their own savings entries" on public.savings_entries;
create policy "Users can view their own savings entries"
  on public.savings_entries
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own savings entries" on public.savings_entries;
create policy "Users can insert their own savings entries"
  on public.savings_entries
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own savings entries" on public.savings_entries;
create policy "Users can update their own savings entries"
  on public.savings_entries
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own savings entries" on public.savings_entries;
create policy "Users can delete their own savings entries"
  on public.savings_entries
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on table public.savings_entries to authenticated;
